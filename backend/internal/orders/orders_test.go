package orders

import (
	"testing"

	"github.com/google/uuid"
	"github.com/ignito/backend/internal/models"
)

func TestComputeShippingMinor(t *testing.T) {
	ship, free := models.ComputeShippingMinor("NGN", 10000000)
	if ship != 1500000 || free != 25000000 {
		t.Fatalf("NGN below threshold: got ship=%d free=%d", ship, free)
	}
	ship, _ = models.ComputeShippingMinor("NGN", 25000000)
	if ship != 0 {
		t.Fatalf("NGN at threshold should be free, got %d", ship)
	}
	ship, free = models.ComputeShippingMinor("USD", 15000)
	if ship != 2500 || free != 20000 {
		t.Fatalf("USD below threshold: got ship=%d free=%d", ship, free)
	}
	ship, _ = models.ComputeShippingMinor("USD", 75000)
	if ship != 0 {
		t.Fatalf("USD above threshold should be free, got %d", ship)
	}
}

func TestValidateCheckoutInput(t *testing.T) {
	svc := NewService(nil, nil, 0)
	valid := CheckoutInput{
		CartID:          uuid.New(),
		Currency:        "ngn",
		Email:           " Ada@Example.com ",
		FirstName:       "Ada",
		LastName:        "Okafor",
		Phone:           "+2348012345678",
		ShippingAddress: "14 Victoria Island Road",
		ShippingCity:    "Lagos",
		ShippingCountry: "Nigeria",
	}
	out, err := svc.ValidateCheckoutInput(valid)
	if err != nil {
		t.Fatalf("expected valid input, got %v", err)
	}
	if out.Currency != "NGN" || out.Email != "ada@example.com" {
		t.Fatalf("unexpected normalization: %+v", out)
	}

	invalid := valid
	invalid.Currency = "EUR"
	if _, err := svc.ValidateCheckoutInput(invalid); err == nil {
		t.Fatalf("expected invalid currency error")
	}
}

func TestIsValidAdminTransition(t *testing.T) {
	if !IsValidAdminTransition(models.OrderStatusPaid, models.OrderStatusProcessing) {
		t.Fatalf("paid -> processing should be valid")
	}
	if !IsValidAdminTransition(models.OrderStatusProcessing, models.OrderStatusShipped) {
		t.Fatalf("processing -> shipped should be valid")
	}
	if IsValidAdminTransition(models.OrderStatusDelivered, models.OrderStatusCancelled) {
		t.Fatalf("delivered -> cancelled should be rejected")
	}
}
