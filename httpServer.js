import http from "http";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const PORT = 3000;

// Recreate __dirname in ES Modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// In-memory vehicle records
const vehicles = [
  {
    id: 1,
    vehicleName: "Hyundai Creta",
    vehicleNumber: "HR26AB1234",
    type: "SUV",
    price: 1500000,
  },
  {
    id: 2,
    vehicleName: "Honda City",
    vehicleNumber: "MH12CD5678",
    type: "Sedan",
    price: 1250000,
  },
  {
    id: 3,
    vehicleName: "Tata Nexon",
    vehicleNumber: "KA01EF9012",
    type: "SUV",
    price: 1100000,
  },
];

// Helper to send HTTP responses with proper headers
const sendResponse = (res, statusCode, contentType, data) => {
  res.writeHead(statusCode, { "Content-Type": contentType });
  res.end(data);
};

// Validate incoming vehicle object for POST /add-vehicle
const validateVehicle = (data) => {
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    return "Request body must be a valid JSON object";
  }

  const { id, vehicleName, vehicleNumber, type, price } = data;

  if (
    id === undefined ||
    id === null ||
    !vehicleName ||
    !vehicleNumber ||
    !type ||
    price === undefined ||
    price === null
  ) {
    return "Missing required fields: id, vehicleName, vehicleNumber, type, and price are required";
  }

  if (typeof id !== "number" || !Number.isFinite(id)) {
    return "Field 'id' must be a valid number";
  }

  if (
    typeof vehicleName !== "string" ||
    vehicleName.trim() === "" ||
    typeof vehicleNumber !== "string" ||
    vehicleNumber.trim() === "" ||
    typeof type !== "string" ||
    type.trim() === ""
  ) {
    return "Fields 'vehicleName', 'vehicleNumber', and 'type' must be non-empty strings";
  }

  if (typeof price !== "number" || !Number.isFinite(price) || price <= 0) {
    return "Field 'price' must be a positive number";
  }

  return null;
};

const server = http.createServer((req, res) => {
  const { method, url } = req;
  const pathname = new URL(url, `http://localhost:${PORT}`).pathname;

  // Route: GET /
  if (method === "GET" && pathname === "/") {
    const html = `
      <!DOCTYPE html>
      <html lang="en">
        <head><meta charset="UTF-8"><title>Vehicle Management</title></head>
        <body style="font-family: Arial, sans-serif; padding: 30px;">
          <h1>Welcome to the Vehicle Management Web Application</h1>
          <p>Built with the Node.js HTTP and FS modules.</p>
          <ul>
            <li><a href="/vehicles">/vehicles</a> — View all vehicles (JSON)</li>
            <li><a href="/about">/about</a> — Application information</li>
            <li><a href="/info">/info</a> — Static HTML info page</li>
          </ul>
        </body>
      </html>
    `;
    return sendResponse(res, 200, "text/html; charset=utf-8", html);
  }

  // Route: GET /vehicles
  if (method === "GET" && pathname === "/vehicles") {
    return sendResponse(
      res,
      200,
      "application/json",
      JSON.stringify(vehicles, null, 2)
    );
  }

  // Route: GET /about
  if (method === "GET" && pathname === "/about") {
    const html = `
      <!DOCTYPE html>
      <html lang="en">
        <head><meta charset="UTF-8"><title>About</title></head>
        <body style="font-family: Arial, sans-serif; padding: 30px;">
          <h1>About Vehicle Management Application</h1>
          <p>This application maintains vehicle records in memory using a JavaScript array.</p>
          <p>Part A uses Node.js built-in <strong>http</strong> and <strong>fs</strong> modules on port 3000.</p>
          <p>Part B provides a full CRUD REST API using <strong>Express.js</strong> on port 4000.</p>
        </body>
      </html>
    `;
    return sendResponse(res, 200, "text/html; charset=utf-8", html);
  }

  // Route: GET /info (Serve static file using fs.readFile)
  if (method === "GET" && pathname === "/info") {
    const filePath = path.join(__dirname, "public", "info.html");
    fs.readFile(filePath, "utf8", (err, content) => {
      if (err) {
        return sendResponse(
          res,
          500,
          "text/plain; charset=utf-8",
          "500 Internal Server Error: Unable to read public/info.html"
        );
      }
      return sendResponse(res, 200, "text/html; charset=utf-8", content);
    });
    return;
  }

  // Route: POST /add-vehicle
  if (method === "POST" && pathname === "/add-vehicle") {
    const chunks = [];

    req.on("data", (chunk) => {
      chunks.push(chunk);
    });

    req.on("end", () => {
      let parsedBody;
      try {
        const rawBody = Buffer.concat(chunks).toString("utf8");
        parsedBody = JSON.parse(rawBody);
      } catch {
        return sendResponse(
          res,
          400,
          "application/json",
          JSON.stringify({ error: "Invalid JSON format" })
        );
      }

      const validationError = validateVehicle(parsedBody);
      if (validationError) {
        return sendResponse(
          res,
          400,
          "application/json",
          JSON.stringify({ error: validationError })
        );
      }

      const duplicate = vehicles.some((v) => v.id === parsedBody.id);
      if (duplicate) {
        return sendResponse(
          res,
          409,
          "application/json",
          JSON.stringify({ error: `Vehicle with ID ${parsedBody.id} already exists` })
        );
      }

      const newVehicle = {
        id: parsedBody.id,
        vehicleName: parsedBody.vehicleName.trim(),
        vehicleNumber: parsedBody.vehicleNumber.trim(),
        type: parsedBody.type.trim(),
        price: parsedBody.price,
      };

      vehicles.push(newVehicle);

      return sendResponse(
        res,
        201,
        "application/json",
        JSON.stringify(
          {
            message: "Vehicle added successfully",
            vehicle: newVehicle,
          },
          null,
          2
        )
      );
    });

    req.on("error", () => {
      return sendResponse(
        res,
        500,
        "application/json",
        JSON.stringify({ error: "Error reading request body" })
      );
    });
    return;
  }

  // Fallback: 404 Not Found
  return sendResponse(
    res,
    404,
    "application/json",
    JSON.stringify({ error: "404 Not Found: Invalid route or HTTP method" })
  );
});

server.listen(PORT, () => {
  console.log(`HTTP Server running at http://localhost:${PORT}`);
});
