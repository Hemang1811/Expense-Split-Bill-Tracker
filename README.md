# SplitTracker — Full-Stack Expense & Split-Bill Tracker

SplitTracker is a full-stack group expense management and bill-splitting web application built with **Java Spring Boot**, **MongoDB Atlas**, and **React**. It enables groups to log shared expenses with multiple splitting strategies, calculate simplified peer-to-peer debt settlements, analyze monthly category spending, and export expense reports to CSV.

---

## Features

- **Group & Member Management:** Create expense groups and manage participants with optional email lookup (`sparse` unique indexing in MongoDB).
- **Multi-Mode Expense Splitting:**
  - **Equal Split:** Automatically divides bills evenly across selected members using `BigDecimal` (`RoundingMode.DOWN`) with deterministic remainder distribution so splits always sum to the exact total.
  - **Exact Amount Split:** Assign custom monetary amounts per member with validation against the total bill.
  - **Percentage Split:** Allocate percentage shares across members with automatic calculation and rounding precision.
- **Full Expense CRUD Lifecycle:** Create, edit (`PUT`), and delete (`DELETE`) group expenses with real-time recalculation of balances and charts.
- **Simplified Debt Settlement Engine:** Computes minimum peer-to-peer payouts across group members to reduce redundant transactions.
- **Interactive Category Analytics:** Visualizes monthly spending breakdowns by category using **Recharts**.
- **One-Click CSV Export:** Download formatted group expense reports directly from the dashboard for offline auditing.

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Backend** | Java, Spring Boot, Spring Web (REST API), Spring Data MongoDB, Lombok, Maven |
| **Frontend** | React, Vite, Tailwind CSS, Recharts, Lucide Icons |
| **Database** | MongoDB Atlas |

---

## Project Structure

```text
Expense-Split-Bill-Tracker/
├── backend/                  # Spring Boot REST API & MongoDB models/repositories
│   ├── src/main/java/com/hemang/splittracker/
│   │   ├── controller/       # REST endpoints for users, groups, expenses, settlements
│   │   ├── model/            # MongoDB @Document entities (User, Group, Expense, SplitDetail)
│   │   ├── repository/       # Spring Data MongoDB repositories
│   │   └── service/          # BigDecimal split calculation & settlement simplification logic
│   └── src/main/resources/
│       └── application.properties.example
├── frontend/                 # React + Vite + Tailwind CSS single-page application
│   └── src/
└── README.md
