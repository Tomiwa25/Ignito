package payments

import (
	"context"
	"crypto/hmac"
	"crypto/sha512"
	"encoding/base64"
	"encoding/hex"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"math"
	"net/http"
	"net/url"
	"strings"
	"time"
)

var (
	ErrPayazaNotConfigured = errors.New("payaza credentials are not configured")
	ErrPayazaRequestFailed = errors.New("payaza verification request failed")
)

type PayazaClient struct {
	baseURL              string
	tenantID             string
	productID            string
	publicKey            string
	apiKey               string
	secretKey            string
	transactionQueryPath string
	httpClient           *http.Client
}

type PayazaConfig struct {
	BaseURL              string
	TenantID             string
	ProductID            string
	PublicKey            string
	APIKey               string
	SecretKey            string
	TransactionQueryPath string
}

func NewPayazaClient(cfg PayazaConfig) *PayazaClient {
	queryPath := strings.TrimSpace(cfg.TransactionQueryPath)
	if queryPath == "" {
		queryPath = "/merchant-collection/transfer_notification_controller/transaction-query"
	}
	if !strings.HasPrefix(queryPath, "/") {
		queryPath = "/" + queryPath
	}

	publicKey := strings.TrimSpace(cfg.PublicKey)
	apiKey := strings.TrimSpace(cfg.APIKey)
	if apiKey == "" {
		apiKey = publicKey
	}

	return &PayazaClient{
		baseURL:              strings.TrimRight(cfg.BaseURL, "/"),
		tenantID:             strings.ToLower(strings.TrimSpace(cfg.TenantID)),
		productID:            strings.TrimSpace(cfg.ProductID),
		publicKey:            publicKey,
		apiKey:               apiKey,
		secretKey:            strings.TrimSpace(cfg.SecretKey),
		transactionQueryPath: queryPath,
		httpClient: &http.Client{
			Timeout: 12 * time.Second,
		},
	}
}

func (p *PayazaClient) Name() string {
	return "payaza"
}

func (p *PayazaClient) PublicKey() string {
	return p.publicKey
}

func (p *PayazaClient) ConnectionMode() string {
	if p.tenantID == "live" {
		return "Live"
	}
	return "Test"
}

func (p *PayazaClient) IsConfigured() bool {
	return p.publicKey != "" && p.apiKey != "" && p.secretKey != ""
}

// AuthHeader returns Payaza's documented header value: "Payaza <base64(apiKey)>".
func (p *PayazaClient) AuthHeader() string {
	return "Payaza " + base64.StdEncoding.EncodeToString([]byte(p.apiKey))
}

// VerifySignature validates x-payaza-signature using constant-time HMAC-SHA512 over raw bytes.
func (p *PayazaClient) VerifySignature(rawBody []byte, signatureHeader string) bool {
	if p.secretKey == "" || len(rawBody) == 0 {
		return false
	}
	sig := strings.TrimSpace(signatureHeader)
	if sig == "" {
		return false
	}

	mac := hmac.New(sha512.New, []byte(p.secretKey))
	mac.Write(rawBody)
	expected := mac.Sum(nil)

	providedBytes, err := hex.DecodeString(strings.ToLower(sig))
	if err != nil {
		return false
	}
	return hmac.Equal(expected, providedBytes)
}

func (p *PayazaClient) VerifyTransaction(ctx context.Context, transactionReference string) (VerificationResult, error) {
	if p.apiKey == "" {
		return VerificationResult{}, ErrPayazaNotConfigured
	}
	ref := strings.TrimSpace(transactionReference)
	if ref == "" {
		return VerificationResult{}, errors.New("transaction reference is required")
	}

	endpoint, err := url.Parse(p.baseURL + p.transactionQueryPath)
	if err != nil {
		return VerificationResult{}, fmt.Errorf("parse payaza url: %w", err)
	}
	q := endpoint.Query()
	q.Set("transaction_reference", ref)
	endpoint.RawQuery = q.Encode()

	req, err := http.NewRequestWithContext(ctx, http.MethodGet, endpoint.String(), nil)
	if err != nil {
		return VerificationResult{}, fmt.Errorf("create payaza request: %w", err)
	}
	req.Header.Set("Authorization", p.AuthHeader())
	req.Header.Set("X-TenantID", p.tenantID)
	if p.productID != "" {
		req.Header.Set("X-ProductID", p.productID)
	}
	req.Header.Set("Accept", "application/json")

	resp, err := p.httpClient.Do(req)
	if err != nil {
		return VerificationResult{}, fmt.Errorf("%w: %v", ErrPayazaRequestFailed, err)
	}
	defer resp.Body.Close()

	body, err := io.ReadAll(io.LimitReader(resp.Body, 1<<20))
	if err != nil {
		return VerificationResult{}, fmt.Errorf("read payaza response: %w", err)
	}
	if resp.StatusCode < 200 || resp.StatusCode >= 300 {
		return VerificationResult{}, fmt.Errorf("%w: HTTP %d", ErrPayazaRequestFailed, resp.StatusCode)
	}

	parsed, err := ParsePayazaPayload(body)
	if err != nil {
		return VerificationResult{}, err
	}
	if parsed.TransactionReference == "" {
		parsed.TransactionReference = ref
	}
	return parsed, nil
}

// ParsePayazaPayload normalizes both webhook payloads and transaction-query responses.
func ParsePayazaPayload(raw []byte) (VerificationResult, error) {
	var envelope map[string]any
	if err := json.Unmarshal(raw, &envelope); err != nil {
		return VerificationResult{}, fmt.Errorf("decode payaza payload: %w", err)
	}

	target := envelope
	if nested, ok := envelope["data"].(map[string]any); ok {
		target = nested
	}

	ref := firstString(target, "transaction_reference", "merchant_transaction_reference")
	if ref == "" {
		ref = firstString(envelope, "transaction_reference", "merchant_transaction_reference")
	}

	rawStatus := firstString(target, "transaction_status", "status")
	if rawStatus == "" {
		rawStatus = firstString(envelope, "transaction_status", "status")
	}
	respCode := firstString(target, "response_code")
	if respCode == "" {
		respCode = firstString(envelope, "response_code")
	}

	currency := extractCurrency(target)
	if currency == "" {
		currency = extractCurrency(envelope)
	}

	amountMajor := firstFloat(target, "transaction_amount", "checkout_amount", "amount")
	if amountMajor == 0 {
		amountMajor = firstFloat(envelope, "transaction_amount", "checkout_amount", "amount")
	}

	return VerificationResult{
		TransactionReference: ref,
		Status:               NormalizeStatus(rawStatus, respCode),
		Currency:             strings.ToUpper(strings.TrimSpace(currency)),
		AmountMinor:          MajorToMinor(amountMajor),
		RawPayload:           append([]byte(nil), raw...),
	}, nil
}

func NormalizeStatus(rawStatus, responseCode string) string {
	s := strings.ToLower(strings.TrimSpace(rawStatus))
	code := strings.TrimSpace(responseCode)

	switch {
	case s == "completed" || s == "success" || s == "successful" || s == "paid" || s == "nip_success" || code == "00":
		return "completed"
	case s == "failed" || s == "declined" || s == "expired" || s == "cancelled" || s == "error":
		return "failed"
	default:
		return "pending"
	}
}

func MajorToMinor(major float64) int64 {
	if major <= 0 {
		return 0
	}
	return int64(math.Round(major * 100))
}

func MinorToMajor(minor int64) float64 {
	return float64(minor) / 100.0
}

func firstString(m map[string]any, keys ...string) string {
	for _, k := range keys {
		if v, ok := m[k].(string); ok && strings.TrimSpace(v) != "" {
			return strings.TrimSpace(v)
		}
	}
	return ""
}

func extractCurrency(m map[string]any) string {
	raw, exists := m["currency"]
	if !exists {
		raw = m["currency_code"]
	}
	switch v := raw.(type) {
	case string:
		return v
	case map[string]any:
		return firstString(v, "code", "iso_code")
	default:
		return ""
	}
}

func firstFloat(m map[string]any, keys ...string) float64 {
	for _, k := range keys {
		switch v := m[k].(type) {
		case float64:
			return v
		case json.Number:
			if f, err := v.Float64(); err == nil {
				return f
			}
		case string:
			var f float64
			if _, err := fmt.Sscanf(strings.TrimSpace(v), "%f", &f); err == nil {
				return f
			}
		}
	}
	return 0
}
