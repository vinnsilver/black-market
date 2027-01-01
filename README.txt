BLACK MARKET — MARKETPLACE

RUN THE SITE LOCALLY
1. Install Node.js 18 or newer.
2. Open this folder in VS Code and run `npm start` in its terminal.
3. Visit http://localhost:3001. The static server is needed for product submissions to load.

HOST THE STOREFRONT ON GITHUB PAGES
1. Create a GitHub repository and add this project to it. Keep `.env` out of the repository; `.gitignore` already excludes it.
2. Push the project to the `main` or `master` branch. The workflow at `.github/workflows/deploy-pages.yml` will publish the storefront automatically.
3. In the repository, open Settings > Pages and set the build and deployment source to GitHub Actions.
4. Open the public URL shown in the workflow's deployment summary. New pushes to `main` or `master` deploy automatically; the workflow can also be started manually from the Actions tab.

GitHub Pages hosts only the static storefront. Product browsing and WhatsApp chat links work, but automatic WhatsApp product intake and persistent server-added listings require the Node.js server described below; GitHub Pages cannot run `server.js` or receive its webhook.

PRODUCT DETAILS
Click or keyboard-focus a product card and press Enter to view its photo, category, price and description. Use “Back to products” to close the details and return to the catalog. The cart has a “Continue shopping” back button too.

EDIT SAMPLE PRODUCTS OR PHOTOS IN CODE
1. The sample catalog is capped at 50 products. Open `app.js` and edit the `baseProducts` array near the top. Change a product's `name`, `category`, `price`, or `icon` values there; as you add your own entries, they replace generated placeholder entries within the 50-product limit.
2. Put replacement pictures in `assets/image/products/` and set that product's `image` value to its relative path, for example `assets/image/products/headphones.jpg`.
3. Save `app.js` and reload the website. There is intentionally no product-editing control on the storefront.

Products that arrive through the optional WhatsApp Cloud API intake are still saved as new listings in `products.json`; that automated intake is separate from changing the sample products in code.

RECEIVE PRODUCTS FROM WHATSAPP
Product-listing requests open a WhatsApp chat to the configured contact, with instructions and a details template. The sender still attaches the product photo and sends the message. Automatic publication requires a WhatsApp Business Cloud API app connected to that same number and a publicly reachable HTTPS deployment. A static host such as GitHub Pages cannot receive WhatsApp webhooks by itself; a normal personal WhatsApp account alone cannot run this webhook.

1. Copy `.env.example` to `.env` and fill in the WhatsApp Cloud API access token, **phone-number ID** from Meta (not the phone number), Meta app secret and a private webhook verification token. Keep `.env` secret; do not commit it or send it to anyone.
2. Deploy this Node server on a host that supports Node.js and HTTPS, and configure persistent storage for `products.json` and `assets/products/` (or replace these local files with persistent storage for your hosting platform).
3. In the Meta app dashboard, configure the callback URL as `https://YOUR-DOMAIN/webhook/whatsapp`, enter the same `WHATSAPP_VERIFY_TOKEN`, and subscribe the app to WhatsApp message webhooks. Use the currently supported Graph API version in `WHATSAPP_GRAPH_VERSION`.
4. Send a product photo to the WhatsApp Business number with the product details in the photo caption, using these lines:

	Name: Blue headphones
	Category: Electronics
	Price: 4200
	Description: Wireless headphones with charging case

	Supported categories: Electronics, Fashion, Home, Accessories, Beauty, Sports, Books, Vehicles. Name, category and positive price are required; description is optional. Only JPEG, PNG and WebP images up to 8 MB are accepted.
5. After verification, the server downloads the photo, saves the product and category, and replies on WhatsApp. It appears at the top of the matching category and product list. Open the public site URL on your phone to view it there, too.

The webhook validates Meta's request signature. Keep the server updated, store secrets only in environment variables, and back up the product JSON and image directory. A production shop should add seller review/moderation and a database before accepting untrusted public submissions.

WHATSAPP ORDERS
The storefront contact is already set to `254794855225` (Kenya international format). Product enquiry, cart-order and “List a product on WhatsApp” links use this number. For automatic incoming listings, the Meta Cloud API must be configured for this number as described above; setting the chat link by itself does not activate the webhook.

The sample inventory and prices are placeholders. Add accurate seller, delivery, privacy and refund information before going live. This project does not process payments.
