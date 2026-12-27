package payments

import (
	"context"
	"crypto/hmac"
	"crypto/sha512"
	"encoding/base64"
	"encoding/hex"
	"net/http"
	"net/http/httptest"
	"testing"
)

func TestPayazaAuthHeader(t *testing.T) {
	client := NewPayazaClient(PayazaConfig{
		BaseURL:   "https://api.payaza.africa/live",
		TenantID:  "test",
		ProductID: "app",
		APIKey:    "test-api-key-123",
	})
	want := "Payaza " + base64.StdEncoding.EncodeToString([]byte("test-api-key-123"))
	if got := client.AuthHeader(); got != want {
		t.Fatalf("AuthHeader() = %q, want %q", got, want)
	}

	fallbackClient := NewPayazaClient(PayazaConfig{
		TenantID:  "test",
		PublicKey: "PZ78-PKTEST-DEMO",
		SecretKey: "PZ78-SKTEST-DEMO",
	})
	if !fallbackClient.IsConfigured() {
		t.Fatalf("expected PublicKey + SecretKey without separate APIKey to count as configured")
	}
	wantFallback := "Payaza " + base64.StdEncoding.EncodeToString([]byte("PZ78-PKTEST-DEMO"))
	if got := fallbackClient.AuthHeader(); got != wantFallback {
		t.Fatalf("fallback AuthHeader() = %q, want %q", got, wantFallback)
	}
}

func TestVerifySignature(t *testing.T) {
	const secret = "pz_secret_test_key"
	payload := []byte(`{"transaction_reference":"IGN-123","transaction_status":"Completed","currency":"NGN","transaction_amount":950000}`)

	mac := hmac.New(sha512.New, []byte(secret))
	mac.Write(payload)
	validSig := hex.EncodeToString(mac.Sum(nil))

	client := NewPayazaClient(PayazaConfig{SecretKey: secret})

	if !client.VerifySignature(payload, validSig) {
		t.Fatalf("expected valid signature to pass")
	}
	if !client.VerifySignature(payload, validSig+"\n") {
		t.Fatalf("expected trimmed valid signature to pass")
	}
	if client.VerifySignature(payload, "deadbeef") {
		t.Fatalf("expected invalid signature to fail")
	}
	tampered := []byte(`{"transaction_reference":"IGN-123","transaction_status":"Completed","currency":"NGN","transaction_amount":1}`)
	if client.VerifySignature(tampered, validSig) {
		t.Fatalf("expected tampered body signature to fail")
	}
}

func TestVerifyTransactionViaMockServer(t *testing.T) {
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.Header.Get("X-TenantID") != "test" {
			t.Errorf("expected X-TenantID=test, got %q", r.Header.Get("X-TenantID"))
		}
		if r.URL.Query().Get("transaction_reference") != "IGN-TEST-001" {
			t.Errorf("unexpected transaction_reference: %q", r.URL.Query().Get("transaction_reference"))
		}
		w.Header().Set("Content-Type", "application/json")
		_, _ = w.Write([]byte(`{
			"success": true,
			"data": {
				"transaction_reference": "IGN-TEST-001",
				"transaction_status": "Completed",
				"transaction_amount": 750.00,
				"currency": {"code": "USD", "name": "US Dollar"}
			}
		}`))
	}))
	defer srv.Close()

	client := NewPayazaClient(PayazaConfig{
		BaseURL:   srv.URL,
		TenantID:  "test",
		ProductID: "app",
		PublicKey: "PZ78-PKTEST-DEMO",
		APIKey:    "api-key",
		SecretKey: "secret-key",
	})

	res, err := client.VerifyTransaction(context.Background(), "IGN-TEST-001")
	if err != nil {
		t.Fatalf("VerifyTransaction error: %v", err)
	}
	if res.Status != "completed" || res.Currency != "USD" || res.AmountMinor != 75000 {
		t.Fatalf("unexpected result: %+v", res)
	}
}

func TestMajorToMinor(t *testing.T) {
	if got := MajorToMinor(950000.50); got != 95000050 {
		t.Fatalf("got %d, want 95000050", got)
	}
	if got := MinorToMajor(75000); got != 750.00 {
		t.Fatalf("got %f, want 750.00", got)
	}
}
