package config

import (
	"bufio"
	"fmt"
	"os"
	"path/filepath"
	"strconv"
	"strings"
	"time"
)

type Config struct {
	AppEnv                     string
	Port                       string
	DatabaseURL                string
	CORSAllowedOrigins         []string
	CookieSecure               bool
	JWTSecret                  string
	AccessTokenTTL             time.Duration
	RefreshTokenTTL            time.Duration
	ReservationTTL             time.Duration
	SeedAdminEmail             string
	SeedAdminPassword          string
	PayazaBaseURL              string
	PayazaTenantID             string
	PayazaProductID            string
	PayazaPublicKey            string
	PayazaAPIKey               string
	PayazaSecretKey            string
	PayazaTransactionQueryPath string
}

func Load() (Config, error) {
	loadDotEnvIfPresent(".env", filepath.Join("..", ".env"))
	appEnv := strings.ToLower(getEnv("APP_ENV", "development"))

	cfg := Config{
		AppEnv:                     appEnv,
		Port:                       getEnv("API_PORT", "8080"),
		DatabaseURL:                os.Getenv("DATABASE_URL"),
		CORSAllowedOrigins:         splitCSV(getEnv("CORS_ALLOWED_ORIGINS", "http://localhost:3000,http://127.0.0.1:3000")),
		CookieSecure:               getBool("COOKIE_SECURE", appEnv == "production"),
		JWTSecret:                  getEnv("JWT_SECRET", ""),
		AccessTokenTTL:             getDuration("ACCESS_TOKEN_TTL", 15*time.Minute),
		RefreshTokenTTL:            getDuration("REFRESH_TOKEN_TTL", 7*24*time.Hour),
		ReservationTTL:             getDuration("RESERVATION_TTL", 30*time.Minute),
		SeedAdminEmail:             strings.TrimSpace(getEnv("SEED_ADMIN_EMAIL", "")),
		SeedAdminPassword:          getEnv("SEED_ADMIN_PASSWORD", ""),
		PayazaBaseURL:              strings.TrimRight(getEnv("PAYAZA_BASE_URL", "https://api.payaza.africa/live"), "/"),
		PayazaTenantID:             strings.ToLower(getEnv("PAYAZA_TENANT_ID", "test")),
		PayazaProductID:            getEnv("PAYAZA_PRODUCT_ID", "app"),
		PayazaPublicKey:            strings.TrimSpace(getEnv("PAYAZA_PUBLIC_KEY", "")),
		PayazaAPIKey:               strings.TrimSpace(getEnv("PAYAZA_API_KEY", "")),
		PayazaSecretKey:            strings.TrimSpace(getEnv("PAYAZA_SECRET_KEY", "")),
		PayazaTransactionQueryPath: getEnv("PAYAZA_TRANSACTION_QUERY_PATH", "/merchant-collection/transfer_notification_controller/transaction-query"),
	}

	if cfg.DatabaseURL == "" {
		return Config{}, fmt.Errorf("DATABASE_URL is required")
	}
	if len(cfg.JWTSecret) < 32 {
		if appEnv == "production" {
			return Config{}, fmt.Errorf("JWT_SECRET must be at least 32 characters in production")
		}
		cfg.JWTSecret = "ignito_dev_only_jwt_secret_replace_before_deploying_32b"
	}
	if cfg.PayazaTenantID != "test" && cfg.PayazaTenantID != "live" {
		return Config{}, fmt.Errorf("PAYAZA_TENANT_ID must be 'test' or 'live'")
	}
	if cfg.PayazaAPIKey == "" {
		cfg.PayazaAPIKey = cfg.PayazaPublicKey
	}

	return cfg, nil
}

func (c Config) IsProduction() bool {
	return c.AppEnv == "production"
}

func (c Config) PayazaConfigured() bool {
	return c.PayazaPublicKey != "" && c.PayazaSecretKey != ""
}

func getEnv(key, fallback string) string {
	if val := strings.TrimSpace(os.Getenv(key)); val != "" {
		return val
	}
	return fallback
}

func getBool(key string, fallback bool) bool {
	raw := strings.TrimSpace(os.Getenv(key))
	if raw == "" {
		return fallback
	}
	parsed, err := strconv.ParseBool(raw)
	if err != nil {
		return fallback
	}
	return parsed
}

func getDuration(key string, fallback time.Duration) time.Duration {
	raw := strings.TrimSpace(os.Getenv(key))
	if raw == "" {
		return fallback
	}
	d, err := time.ParseDuration(raw)
	if err != nil || d <= 0 {
		return fallback
	}
	return d
}

func splitCSV(raw string) []string {
	parts := strings.Split(raw, ",")
	out := make([]string, 0, len(parts))
	for _, p := range parts {
		if trimmed := strings.TrimSpace(p); trimmed != "" {
			out = append(out, trimmed)
		}
	}
	return out
}

func loadDotEnvIfPresent(paths ...string) {
	for _, p := range paths {
		f, err := os.Open(p)
		if err != nil {
			continue
		}
		scanner := bufio.NewScanner(f)
		for scanner.Scan() {
			line := strings.TrimSpace(strings.TrimPrefix(scanner.Text(), "\ufeff"))
			if line == "" || strings.HasPrefix(line, "#") {
				continue
			}
			key, val, ok := strings.Cut(line, "=")
			if !ok {
				continue
			}
			key = strings.TrimSpace(key)
			val = strings.TrimSpace(val)
			if len(val) >= 2 && ((val[0] == '"' && val[len(val)-1] == '"') || (val[0] == '\'' && val[len(val)-1] == '\'')) {
				val = val[1 : len(val)-1]
			}
			if key == "" {
				continue
			}
			if existing, exists := os.LookupEnv(key); !exists || existing == "" {
				_ = os.Setenv(key, val)
			}
		}
		_ = f.Close()
		return
	}
}
