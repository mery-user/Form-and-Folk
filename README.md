# Form & Folk

Form & Folk is a local-first marketplace prototype for commissioning made-to-measure furniture, joinery, and handmade home objects. Browse a visual catalogue, customize a reference piece, check its dimensions against a space, compare compatible makers, and save a sample commission with downloadable PDF documents.

The project is designed to run on a standard Node.js installation. It does not require a framework installation, an API key, an external service, or a network connection after the project files are available.

## Contents

- [Features](#features)
- [Requirements](#requirements)
- [Run locally](#run-locally)
- [Try the main workflow](#try-the-main-workflow)
- [3D workshop and space check](#3d-workshop-and-space-check)
- [Orders and documents](#orders-and-documents)
- [Local data and privacy](#local-data-and-privacy)
- [Tests](#tests)
- [Project structure](#project-structure)
- [Current prototype scope](#current-prototype-scope)

## Features

- An English-language homepage, artisan directory, profiles, and searchable product catalogue.
- Forty illustrated reference products across seating, tables, storage, joinery, and handmade objects.
- Eight fictional international maker profiles with sample ratings and specialty matching.
- Product customization for width, depth, height, material, style, and finish.
- A procedural 3D planning view for each catalogue product, with orbit controls, dimension labels, and front, side, top, and perspective views.
- A room-fit check that applies user-entered clearance and can suggest a smaller valid size.
- A scaled OBJ export of the planning model, in millimetres.
- A sample order workflow with maker-specific price estimates.
- Downloadable invoice and illustrated product-specification PDFs.
- A separate furniture-design studio at `/studio.html`, including a 3D editor for cabinet-style furniture and freeform board assemblies.

## Requirements

- Node.js 18 or later.
- A current desktop or mobile web browser.

The application uses only browser APIs and Node.js built-ins. There are no npm runtime dependencies to install.

## Run locally

1. Clone or download this repository.
2. Open a terminal in the project directory.
3. Start the server:

   ```bash
   npm start
   ```

4. Open [http://127.0.0.1:5173/](http://127.0.0.1:5173/) in a browser.

The server prints its local address when it starts. Press `Ctrl+C` in the terminal to stop it.

To use another port or host, set `PORT` or `HOST` before starting the server:

```bash
PORT=8080 npm start
```

The default host is `127.0.0.1`. Use a different host only when you need other devices on your local network to reach the development server.

## Try the main workflow

1. From the homepage, open **Collection** or **Artisans**.
2. Choose a reference product. The catalogue includes furniture, windows, drawers, ceramics, baskets, and textiles.
3. On the product page, set finished width, depth, and height in centimetres. Choose the available model detail, material, and finish. The estimate updates as you edit.
4. Open **3D workshop** to inspect the planning model and measurements.
5. Open **Will it fit my space?** and enter the available width, depth, height, and desired clearance.
6. If the product is too large, review and apply the proposed dimensions. The product size and estimate update together.
7. Select **Choose an artisan**, choose a compatible fictional maker, enter a name for the sample invoice, and confirm the commission.
8. Download the invoice and product specification from the confirmation page. Open **My orders** to return to saved sample orders.

## 3D workshop and space check

The 3D view is a procedural, schematic planning model generated in the browser from the chosen catalogue product and its dimensions. Drag to orbit, use the arrow keys while the view is focused, or choose a standard camera view. The dimension slider adjusts the selected axis. The OBJ file describes the same outer dimensions in millimetres, with the vertical axis represented by Y.

The fit check compares the piece with a rectangular installation space in its normal orientation. The requested clearance is reserved on both sides, behind the piece, and above it. If a fit is impossible at the current size, the tool can propose a smaller whole-centimetre size within the allowed range. The user should confirm room measurements and final details with the maker before production.

The OBJ and PDF files communicate the visual reference and target dimensions. They are not engineered construction drawings, cut lists, joinery details, or manufacturing-ready CAD.

## Orders and documents

The estimate is calculated from sample product prices, selected size and finish, and a fictional maker's sample rate. Confirming a commission creates a local demonstration order. It does not take payment, contact a maker, or submit an external request.

The **invoice** PDF summarizes the sample order, customer name, chosen maker, and sample price in USD. The **product specification** PDF includes the reference image, maker, care guidance, selected dimensions and materials, proportional views, and a small 3D preview.

## Local data and privacy

Artisan profiles and sample orders are stored in IndexedDB in the current browser and on the current site origin. Product drafts and fit-check inputs use session storage for the current tab. The original design studio saves projects in browser local storage. Clearing browser data removes these local records. No account or remote backend is configured in this prototype.

All artisan names, biographies, ratings, reviews, and offered prices are fictional demonstration data. USD estimates are examples, not commercial offers.

## Tests

Run the automated tests with:

```bash
npm test
```

The tests check catalogue assets and specifications, 3D model dimensions, space-fit calculations, cabinet geometry, and the generated furniture parts list.

## Project structure

```text
.
├── assets/                  # Local product, artisan, and workshop photographs
├── index.html               # Form & Folk marketplace
├── studio.html              # Furniture-design studio
├── server.mjs               # Dependency-free local HTTP server
├── src/
│   ├── catalogue.js         # Products, maker profiles, and material options
│   ├── folk.js              # Marketplace pages and user workflows
│   ├── piece-geometry.js    # Procedural catalogue-product geometry
│   ├── piece-preview.js     # 3D view, controls, measurements, and fit UI
│   ├── mesh-raster.js       # Browser canvas surface rendering
│   ├── space-fit.js         # Dimension and clearance calculation
│   ├── folk-documents.js    # Invoice and specification PDF exports
│   ├── order-store.js       # Local demo data persistence
│   ├── app.js               # Furniture-design studio interface
│   ├── model.js             # Cabinet model and cut-list calculations
│   └── assembly.js          # Freeform furniture assembly geometry
└── tests/                   # Automated Node.js tests
```

## Current prototype scope

Form & Folk demonstrates the product-design and artisan-selection workflow with local data. It does not include user accounts, a hosted database, real artisan onboarding, messaging, payments, delivery estimates, or production integrations. Product images show reference designs. Updating a specification changes the measured 3D planning model; it does not generate a new photorealistic image.
