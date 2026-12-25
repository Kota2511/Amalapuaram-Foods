# WhatsApp Ordering Configuration Guide

Amalapuram Food Finder uses a **server-side, admin-managed configuration file** so no fake menus, guessed prices, or unverified WhatsApp numbers are ever displayed.

File location:
`server/data/restaurantOrderingConfig.json`

Template reference (not loaded by the server):
`server/data/restaurantOrderingConfig.example.json`

## Enabling WhatsApp Ordering for a Restaurant

1. Confirm the restaurant's **exact Google Place ID** from `GET /api/restaurants` or its detail URL (`/restaurants/<PLACE_ID>`).
2. Obtain explicit permission from the restaurant confirming their **WhatsApp-enabled Indian mobile number** (`10` digits starting with `6`, `7`, `8`, or `9`, or `91` + `10` digits).
   - Never assume a listed landline or Google Places phone number supports WhatsApp.
3. Add an entry under `"restaurants"` keyed by that `placeId`:

```json
{
  "version": 1,
  "restaurants": {
    "ChIJ_REAL_PLACE_ID": {
      "whatsappNumber": "919876543210",
      "whatsappAuthorized": true,
      "pickupAvailable": true,
      "deliveryAvailable": true,
      "deliveryChargeInr": 30,
      "menuLastUpdated": "2026-12-25",
      "menu": [
        {
          "id": "chicken-dum-biryani",
          "name": "Chicken Dum Biryani",
          "description": "Verified description from the restaurant menu.",
          "priceInr": 220,
          "category": "Biryani",
          "imageUrl": null,
          "imageType": null,
          "available": true,
          "dietary": "non-veg"
        }
      ]
    }
  }
}
```

## Field Rules

| Field                | Required     | Rules                                                                                                                                     |
| -------------------- | ------------ | ----------------------------------------------------------------------------------------------------------------------------------------- |
| `whatsappNumber`     | For ordering | Indian mobile number only (`91XXXXXXXXXX`). Normalized and validated server-side.                                                         |
| `whatsappAuthorized` | For ordering | Must be `true`. If `false` or omitted, ordering is disabled and users see _"WhatsApp ordering is not available for this restaurant yet."_ |
| `pickupAvailable`    | Optional     | Defaults to `true`.                                                                                                                       |
| `deliveryAvailable`  | Optional     | Defaults to `false`. Set `true` only when the restaurant offers delivery.                                                                 |
| `deliveryChargeInr`  | Optional     | Leave `null` unless explicitly provided by the restaurant. Never invent delivery charges.                                                 |
| `menu[].category`    | Optional     | One of: `Breakfast`, `Lunch`, `Dinner`, `Biryani`, `Meals`, `Starters`, `Snacks`, `Beverages`, `Desserts`.                                |
| `menu[].imageType`   | Optional     | `"verified"` for real menu photographs, `"illustrative"` for example imagery (labeled clearly in UI), or `null`.                          |
| `menu[].dietary`     | Optional     | `"veg"`, `"non-veg"`, or `"unknown"`. Never guess.                                                                                        |
| `menu[].available`   | Optional     | Defaults to `true`. Set `false` to block checkout for out-of-stock items.                                                                 |

## Security Notes

- The backend endpoint `POST /api/orders/prepare` re-validates every item ID, quantity, availability flag, price, delivery option, delivery charge, and authorized WhatsApp number from `server/data/restaurantOrderingConfig.json`. Client-submitted prices and totals are never trusted.
- Customer phone numbers and full delivery addresses are **never** logged by the server and **never** saved in `localStorage`.
- Messages are sent manually by the customer via `https://wa.me/91XXXXXXXXXX?text=...` (official click-to-chat URL). Orders remain **Waiting for restaurant confirmation** until the restaurant responds.
