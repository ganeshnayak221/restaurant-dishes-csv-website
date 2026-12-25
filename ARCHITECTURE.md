
# Twiggy Genie – System Architecture

## 1. System Overview

Twiggy Genie is a conversational food-ordering application that connects a chat interface with restaurant menu data and MCP-based tools.

## 2. Architecture Diagram

```mermaid
flowchart TD
    A[User] --> B[Chat Interface]
    B --> C[Application Backend]
    C --> D[AI Model / API]
    D --> E[MCP Tool Layer]
    E --> F[Restaurant Search]
    E --> G[Dish Search]
    E --> H[Cart Management]
    E --> I[Order Preview]
    F --> J[Restaurant Data]
    G --> K[Dish Data]
    H --> L[Cart State]
    I --> L
    J --> M[CSV / JSON Data]
    K --> M
```

This is a conceptual diagram. Adjust it to match the actual runtime flow.

## 3. Main Components

### Frontend
- Provides the conversational interface.
- Displays restaurant and dish information.
- Shows cart and order preview information.
- Sends user requests to the application backend.

### AI Layer
- Interprets natural-language food requests.
- Determines the appropriate tool or action.
- Generates conversational responses.

### MCP Tool Layer
The MCP integration provides structured operations for food discovery and ordering.

Document the exact tool names from the implementation:
- Restaurant search: [Exact tool name]
- Menu search: [Exact tool name]
- Add to cart: [Exact tool name]
- Order preview: [Exact tool name]

Do not rename the implemented tools.

### Data Layer
The project uses restaurant and dish information stored in CSV and JSON files.

Data includes the information defined in the actual project schemas.

## 4. Data Model

Conceptual entities:

### Restaurant
- Restaurant ID
- Restaurant name
- Location
- Available menu information

### Dish
- Dish ID
- Dish name
- Restaurant ID
- Price
- Food category
- Availability

### Cart Item
- Dish ID
- Quantity
- Price

Verify these fields against the actual CSV and JSON schemas.

## 5. Request Flow

1. User sends a natural-language message.
2. The application processes the message.
3. The AI layer determines the requested action.
4. The relevant MCP tool is invoked.
5. The tool retrieves or updates the relevant data.
6. The result is returned to the AI layer.
7. The chat interface displays the response.

## 6. Technology Stack

Document the actual technologies used:

- Frontend: [Actual framework]
- Backend: [Actual backend]
- AI Provider: [Actual provider]
- Protocol: Model Context Protocol
- Data Storage: CSV / JSON
- Hosting: Vercel

## 7. Design Trade-offs

### CSV and JSON Data
Advantages:
- Simple to maintain.
- Easy to inspect and modify.
- Suitable for a prototype.

Limitations:
- Not ideal for concurrent writes.
- Limited querying and transaction support.

### MCP Integration
Advantages:
- Structured tool interactions.
- Separates AI reasoning from application operations.
- Supports reusable tools.

### AI Integration
Advantages:
- Natural-language interaction.
- Flexible food discovery.

Limitations:
- API usage limits.
- Response latency.
- AI output requires validation.

## 8. Security

- Store API keys in environment variables.
- Never expose secrets in frontend code.
- Validate tool inputs.
- Validate cart quantities and prices on the server.
- Do not expose private credentials in Git history.

## 9. Deployment

The application is deployed using Vercel.

Live URL:
https://restaurant-dishes-csv-website.vercel.app/

## 10. Future Improvements

- Persistent database.
- User authentication.
- Real restaurant integrations.
- Order tracking.
- Improved recommendation system.
