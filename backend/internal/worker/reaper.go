package worker

import (
	"context"
	"log/slog"
	"time"

	"github.com/ignito/backend/internal/orders"
	"github.com/jackc/pgx/v5/pgxpool"
)

func StartBackground(ctx context.Context, pool *pgxpool.Pool, orderSvc *orders.Service, logger *slog.Logger) {
	ticker := time.NewTicker(1 * time.Minute)
	defer ticker.Stop()

	for {
		select {
		case <-ctx.Done():
			return
		case <-ticker.C:
			released, err := orderSvc.ReleaseExpiredReservations(ctx)
			if err != nil {
				logger.Error("reservation_reaper_error", "error", err)
			} else if released > 0 {
				logger.Info("reservations_released", "count", released)
			}

			// Mark outbox events as dispatched (hook point for email/SNS workers).
			_, err = pool.Exec(ctx, `
				UPDATE outbox_events SET published_at = NOW()
				WHERE id IN (
					SELECT id FROM outbox_events WHERE published_at IS NULL ORDER BY created_at ASC LIMIT 25
				)
			`)
			if err != nil {
				logger.Error("outbox_dispatch_error", "error", err)
			}
		}
	}
}
