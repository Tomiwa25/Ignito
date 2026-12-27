package main

import (
	"context"
	"errors"
	"log/slog"
	"net/http"
	"os"
	"os/signal"
	"syscall"
	"time"

	"github.com/ignito/backend/internal/auth"
	"github.com/ignito/backend/internal/config"
	"github.com/ignito/backend/internal/db"
	"github.com/ignito/backend/internal/orders"
	"github.com/ignito/backend/internal/payments"
	"github.com/ignito/backend/internal/server"
	"github.com/ignito/backend/internal/worker"
)

func main() {
	logger := slog.New(slog.NewJSONHandler(os.Stdout, &slog.HandlerOptions{
		Level: slog.LevelInfo,
	}))

	cfg, err := config.Load()
	if err != nil {
		logger.Error("config_error", "error", err)
		os.Exit(1)
	}

	ctx, stop := signal.NotifyContext(context.Background(), syscall.SIGINT, syscall.SIGTERM)
	defer stop()

	pool, err := db.Connect(ctx, cfg.DatabaseURL)
	if err != nil {
		logger.Error("database_connect_error", "error", err)
		os.Exit(1)
	}
	defer pool.Close()

	if err := db.Migrate(ctx, pool); err != nil {
		logger.Error("database_migration_error", "error", err)
		os.Exit(1)
	}
	logger.Info("database_migrations_applied")

	if err := auth.EnsureAdminSeed(ctx, pool, cfg.SeedAdminEmail, cfg.SeedAdminPassword); err != nil {
		logger.Error("admin_seed_error", "error", err)
	}

	payaza := payments.NewPayazaClient(payments.PayazaConfig{
		BaseURL:              cfg.PayazaBaseURL,
		TenantID:             cfg.PayazaTenantID,
		ProductID:            cfg.PayazaProductID,
		PublicKey:            cfg.PayazaPublicKey,
		APIKey:               cfg.PayazaAPIKey,
		SecretKey:            cfg.PayazaSecretKey,
		TransactionQueryPath: cfg.PayazaTransactionQueryPath,
	})
	orderSvc := orders.NewService(pool, payaza, cfg.ReservationTTL)

	go worker.StartBackground(ctx, pool, orderSvc, logger)

	handler := server.NewRouter(cfg, pool, logger, payaza, orderSvc)
	srv := &http.Server{
		Addr:         ":" + cfg.Port,
		Handler:      handler,
		ReadTimeout:  15 * time.Second,
		WriteTimeout: 30 * time.Second,
		IdleTimeout:  60 * time.Second,
	}

	go func() {
		logger.Info("ignito_api_listening",
			"port", cfg.Port,
			"env", cfg.AppEnv,
			"payaza_configured", payaza.IsConfigured(),
			"payaza_mode", payaza.ConnectionMode(),
		)
		if err := srv.ListenAndServe(); err != nil && !errors.Is(err, http.ErrServerClosed) {
			logger.Error("server_error", "error", err)
			stop()
		}
	}()

	<-ctx.Done()
	logger.Info("shutting_down_gracefully")
	shutdownCtx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()
	if err := srv.Shutdown(shutdownCtx); err != nil {
		logger.Error("shutdown_error", "error", err)
	}
}
