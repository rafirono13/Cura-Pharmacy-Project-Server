## Core Technologies

- **Runtime:** Node.js
- **Framework:** Express.js
- **Database:** MongoDB Atlas
- **Authentication:** Firebase Admin SDK (for token verification)
- **Payments:** Stripe API
- **Deployment:** Vercel
- **Linting:** ESLint (for code quality and consistency)

---

## API Endpoints Overview

All API routes are prefixed with their respective resource names (e.g., `/users`, `/medicines`).

| Endpoint                          | Method   | Description                                             | Protection     |
| --------------------------------- | -------- | ------------------------------------------------------- | -------------- |
| `/users`                          | `GET`    | Get all users.                                          | Admin          |
| `/users`                          | `POST`   | Create a new user.                                      | Public         |
| `/users/:email`                   | `GET`    | Get a user's role.                                      | User (Self)    |
| `/users/:id/role`                 | `PATCH`  | Update a user's role.                                   | Admin          |
| `/medicines`                      | `GET`    | Get all medicines with search, sort, and pagination.    | Public         |
| `/medicines`                      | `POST`   | Add a new medicine.                                     | Seller         |
| `/medicines/:id`                  | `GET`    | Get a single medicine by its ID.                        | Public         |
| `/medicines/:id`                  | `PATCH`  | Update a medicine.                                      | Seller (Owner) |
| `/medicines/:id`                  | `DELETE` | Delete a medicine.                                      | Admin          |
| `/cart/:email`                    | `GET`    | Get a user's cart.                                      | User (Self)    |
| `/cart`                           | `POST`   | Add an item to the cart.                                | User (Self)    |
| `/payments/initiate`              | `POST`   | Create a pending payment record before checkout.        | User (Self)    |
| `/payments/create-payment-intent` | `POST`   | Create a Stripe payment intent.                         | User (Self)    |
| `/payments/:id/complete`          | `PATCH`  | Finalize a payment after successful Stripe transaction. | User (Self)    |
| `/payments/admin/all`             | `GET`    | Get all payment records.                                | Admin          |
| `/payments/history/:email`        | `GET`    | Get a user's payment history.                           | User (Self)    |
| `/sales-report`                   | `GET`    | Get a sales report with date-range filtering.           | Admin          |
| `/ads`                            | `POST`   | Submit a medicine for advertisement.                    | Seller         |
| `/ads/:id/toggle`                 | `PATCH`  | Toggle an ad's banner status.                           | Admin          |
| `/banners`                        | `GET`    | Get all active banners for the homepage.                | Public         |
| `/categories`                     | `GET`    | Get all medicine categories.                            | Public         |
| `/categories`                     | `POST`   | Add a new category.                                     | Admin          |

---

## Setup & Installation

To run this server locally, follow these steps:

1.  **Clone the repository:**

    ```bash
    git clone <your-backend-repo-url>
    cd <your-backend-repo-directory>
    ```

2.  **Install dependencies:**

    ```bash
    npm install
    ```

3.  **Create a `.env` file** in the root of your project and add your secret keys:

    ```env
    # Server Port
    PORT=5000

    # MongoDB Connection String
    MONGO_URI=your_mongodb_connection_string

    # Stripe Secret Key
    STRIPE_SECRET_KEY=your_stripe_secret_key
    ```

4.  **Add Firebase Admin SDK Key:**

    - Place your `FirebaseServiceAccountKey.json` file in the root directory of the project.
    - **Important:** Ensure this file is listed in your `.gitignore` to prevent it from being committed.

5.  **Start the development server:**
    ```bash
    npm start
    ```

The server will be running on `http://localhost:5000`.
