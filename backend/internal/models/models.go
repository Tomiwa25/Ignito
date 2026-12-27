package models

import (
	"time"

	"github.com/google/uuid"
)

const (
	CurrencyNGN = "NGN"
	CurrencyUSD = "USD"

	RoleCustomer = "customer"
	RoleAdmin    = "admin"

	OrderStatusPendingPayment = "pending_payment"
	OrderStatusPaid           = "paid"
	OrderStatusProcessing     = "processing"
	OrderStatusShipped        = "shipped"
	OrderStatusDelivered      = "delivered"
	OrderStatusCancelled      = "cancelled"
	OrderStatusExpired        = "expired"
)

type User struct {
	ID        uuid.UUID `json:"id"`
	Email     string    `json:"email"`
	FullName  string    `json:"full_name"`
	Role      string    `json:"role"`
	CreatedAt time.Time `json:"created_at"`
}

type Category struct {
	ID          uuid.UUID `json:"id"`
	Slug        string    `json:"slug"`
	Name        string    `json:"name"`
	Description string    `json:"description"`
	SortOrder   int       `json:"sort_order"`
	ImageURL    string    `json:"image_url,omitempty"`
}

type ProductImage struct {
	ID        uuid.UUID `json:"id"`
	URL       string    `json:"url"`
	AltText   string    `json:"alt_text"`
	SortOrder int       `json:"sort_order"`
	IsPrimary bool      `json:"is_primary"`
}

type ProductVariant struct {
	ID                uuid.UUID `json:"id"`
	ProductID         uuid.UUID `json:"product_id"`
	SKU               string    `json:"sku"`
	Label             string    `json:"label"`
	Finish            string    `json:"finish"`
	Size              string    `json:"size,omitempty"`
	PriceNGNKobo      int64     `json:"price_ngn_kobo"`
	PriceUSDCents     int64     `json:"price_usd_cents"`
	StockQuantity     int       `json:"stock_quantity"`
	ReservedQuantity  int       `json:"reserved_quantity"`
	AvailableQuantity int       `json:"available_quantity"`
}

type Product struct {
	ID                uuid.UUID        `json:"id"`
	Slug              string           `json:"slug"`
	Name              string           `json:"name"`
	Subtitle          string           `json:"subtitle"`
	Description       string           `json:"description"`
	Material          string           `json:"material"`
	CareNotes         string           `json:"care_notes"`
	ProvenanceNote    string           `json:"provenance_note"`
	Badge             string           `json:"badge,omitempty"`
	ArtworkKey        string           `json:"artwork_key"`
	BasePriceNGNKobo  int64            `json:"base_price_ngn_kobo"`
	BasePriceUSDCents int64            `json:"base_price_usd_cents"`
	IsFeatured        bool             `json:"is_featured"`
	IsNewArrival      bool             `json:"is_new_arrival"`
	IsBestSeller      bool             `json:"is_best_seller"`
	Status            string           `json:"status"`
	Categories        []string         `json:"categories"`
	Images            []ProductImage   `json:"images,omitempty"`
	Variants          []ProductVariant `json:"variants,omitempty"`
	TotalAvailable    int              `json:"total_available"`
	CreatedAt         time.Time        `json:"created_at"`
	UpdatedAt         time.Time        `json:"updated_at"`
}

type HomePayload struct {
	Categories      []Category `json:"categories"`
	MostCoveted     []Product  `json:"most_coveted"`
	SpotlightRing   *Product   `json:"spotlight_ring,omitempty"`
	PopularEarrings []Product  `json:"popular_earrings"`
}

type CartItem struct {
	ID             uuid.UUID `json:"id"`
	VariantID      uuid.UUID `json:"variant_id"`
	ProductID      uuid.UUID `json:"product_id"`
	ProductSlug    string    `json:"product_slug"`
	ProductName    string    `json:"product_name"`
	ArtworkKey     string    `json:"artwork_key"`
	ImageURL       string    `json:"image_url,omitempty"`
	VariantSKU     string    `json:"variant_sku"`
	VariantLabel   string    `json:"variant_label"`
	Quantity       int       `json:"quantity"`
	AvailableStock int       `json:"available_stock"`
	PriceNGNKobo   int64     `json:"price_ngn_kobo"`
	PriceUSDCents  int64     `json:"price_usd_cents"`
	UnitPriceMinor int64     `json:"unit_price_minor"`
	LineTotalMinor int64     `json:"line_total_minor"`
}

type Cart struct {
	ID            uuid.UUID  `json:"id"`
	Currency      string     `json:"currency"`
	Items         []CartItem `json:"items"`
	ItemCount     int        `json:"item_count"`
	SubtotalMinor int64      `json:"subtotal_minor"`
	ShippingMinor int64      `json:"shipping_minor"`
	TotalMinor    int64      `json:"total_minor"`
	FreeShipAbove int64      `json:"free_shipping_above_minor"`
}

type OrderItem struct {
	ID             uuid.UUID `json:"id"`
	ProductID      uuid.UUID `json:"product_id"`
	VariantID      uuid.UUID `json:"variant_id"`
	ProductTitle   string    `json:"product_title"`
	VariantSKU     string    `json:"variant_sku"`
	VariantLabel   string    `json:"variant_label"`
	Quantity       int       `json:"quantity"`
	UnitPriceMinor int64     `json:"unit_price_minor"`
	LineTotalMinor int64     `json:"line_total_minor"`
	Currency       string    `json:"currency"`
}

type Order struct {
	ID                   uuid.UUID   `json:"id"`
	OrderNumber          string      `json:"order_number"`
	TransactionReference string      `json:"transaction_reference"`
	UserID               *uuid.UUID  `json:"user_id,omitempty"`
	CustomerEmail        string      `json:"customer_email"`
	CustomerFirstName    string      `json:"customer_first_name"`
	CustomerLastName     string      `json:"customer_last_name"`
	CustomerPhone        string      `json:"customer_phone"`
	ShippingAddress      string      `json:"shipping_address"`
	ShippingCity         string      `json:"shipping_city"`
	ShippingCountry      string      `json:"shipping_country"`
	Currency             string      `json:"currency"`
	SubtotalMinor        int64       `json:"subtotal_minor"`
	ShippingMinor        int64       `json:"shipping_minor"`
	TotalMinor           int64       `json:"total_minor"`
	Status               string      `json:"status"`
	PaymentProvider      string      `json:"payment_provider"`
	PaymentStatus        string      `json:"payment_status"`
	ExpiresAt            *time.Time  `json:"expires_at,omitempty"`
	PaidAt               *time.Time  `json:"paid_at,omitempty"`
	Items                []OrderItem `json:"items"`
	CreatedAt            time.Time   `json:"created_at"`
	UpdatedAt            time.Time   `json:"updated_at"`
}

type PayazaCheckoutInit struct {
	MerchantKey          string  `json:"merchant_key"`
	ConnectionMode       string  `json:"connection_mode"`
	CheckoutAmount       float64 `json:"checkout_amount"`
	CurrencyCode         string  `json:"currency_code"`
	EmailAddress         string  `json:"email_address"`
	FirstName            string  `json:"first_name"`
	LastName             string  `json:"last_name"`
	PhoneNumber          string  `json:"phone_number"`
	TransactionReference string  `json:"transaction_reference"`
	OrderNumber          string  `json:"order_number"`
	Configured           bool    `json:"configured"`
}

type CheckoutResponse struct {
	Order  Order              `json:"order"`
	Payaza PayazaCheckoutInit `json:"payaza"`
}

func IsValidCurrency(c string) bool {
	return c == CurrencyNGN || c == CurrencyUSD
}

func ComputeShippingMinor(currency string, subtotalMinor int64) (shippingMinor int64, freeAbove int64) {
	if subtotalMinor <= 0 {
		if currency == CurrencyUSD {
			return 0, 20000
		}
		return 0, 25000000
	}
	if currency == CurrencyUSD {
		freeAbove = 20000 // $200.00
		if subtotalMinor >= freeAbove {
			return 0, freeAbove
		}
		return 2500, freeAbove // $25.00
	}
	freeAbove = 25000000 // NGN 250,000.00
	if subtotalMinor >= freeAbove {
		return 0, freeAbove
	}
	return 1500000, freeAbove // NGN 15,000.00
}
