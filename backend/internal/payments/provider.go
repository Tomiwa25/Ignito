package payments

import "context"

type VerificationResult struct {
	TransactionReference string
	Status               string // "completed" | "pending" | "failed"
	Currency             string
	AmountMinor          int64
	RawPayload           []byte
}

type Provider interface {
	Name() string
	PublicKey() string
	ConnectionMode() string
	IsConfigured() bool
	VerifySignature(rawBody []byte, signatureHeader string) bool
	VerifyTransaction(ctx context.Context, transactionReference string) (VerificationResult, error)
}
