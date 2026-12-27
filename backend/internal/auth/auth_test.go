package auth

import (
	"testing"
	"time"

	"github.com/google/uuid"
)

func TestPasswordHashAndVerify(t *testing.T) {
	hash, err := HashPassword("SculpturalGold!2026")
	if err != nil {
		t.Fatalf("HashPassword error: %v", err)
	}
	if !VerifyPassword("SculpturalGold!2026", hash) {
		t.Fatalf("expected valid password to verify")
	}
	if VerifyPassword("wrong-password", hash) {
		t.Fatalf("expected invalid password to fail")
	}
}

func TestAccessTokenRoundTrip(t *testing.T) {
	svc := NewTokenService("super_secret_test_key_at_least_32_bytes_long", 15*time.Minute, 24*time.Hour)
	uid := uuid.New()

	tok, err := svc.SignAccessToken(uid, "collector@ignito.studio", "admin")
	if err != nil {
		t.Fatalf("SignAccessToken error: %v", err)
	}
	claims, err := svc.ParseAccessToken(tok)
	if err != nil {
		t.Fatalf("ParseAccessToken error: %v", err)
	}
	if claims.UserID != uid.String() || claims.Role != "admin" || claims.Email != "collector@ignito.studio" {
		t.Fatalf("unexpected claims: %+v", claims)
	}
}
