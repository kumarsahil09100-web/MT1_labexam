import express from "express";

const app = express();
const PORT = 4000;

// Middleware to parse incoming JSON requests
app.use(express.json());

// Handle malformed JSON request bodies cleanly with 400
app.use((err, req, res, next) => {
  if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
    return res.status(400).json({ error: "Invalid JSON payload" });
  }
  next(err);
});

// In-memory array with at least three sample vehicle records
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

// Helper to parse and validate :id route parameter
const parseVehicleId = (idParam) => {
  if (!/^\d+$/.test(idParam)) {
    return null;
  }
  return Number(idParam);
};

// Helper to validate vehicle fields
const validateVehicleBody = (body, requireId = true) => {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return "Request body must be a valid JSON object";
  }

  const { id, vehicleName, vehicleNumber, type, price } = body;

  if (requireId) {
    if (
      id === undefined ||
      id === null ||
      typeof id !== "number" ||
      !Number.isFinite(id)
    ) {
      return "Required field 'id' is missing or must be a valid number";
    }
  }

  if (
    !vehicleName ||
    !vehicleNumber ||
    !type ||
    price === undefined ||
    price === null
  ) {
    return "Missing required fields: vehicleName, vehicleNumber, type, and price are required";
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

// GET /vehicles — Retrieve all vehicles
app.get("/vehicles", (req, res) => {
  res.status(200).json(vehicles);
});

// GET /vehicles/:id — Retrieve vehicle by ID
app.get("/vehicles/:id", (req, res) => {
  const id = parseVehicleId(req.params.id);
  if (id === null) {
    return res.status(400).json({ error: "Invalid vehicle ID" });
  }

  const vehicle = vehicles.find((v) => v.id === id);
  if (!vehicle) {
    return res.status(404).json({ error: `Vehicle with ID ${id} not found` });
  }

  res.status(200).json(vehicle);
});

// POST /vehicles — Add a new vehicle
app.post("/vehicles", (req, res) => {
  const body = req.body ?? {};
  const validationError = validateVehicleBody(body, true);
  if (validationError) {
    return res.status(400).json({ error: validationError });
  }

  const duplicate = vehicles.some((v) => v.id === body.id);
  if (duplicate) {
    return res
      .status(409)
      .json({ error: `Vehicle with ID ${body.id} already exists` });
  }

  const newVehicle = {
    id: body.id,
    vehicleName: body.vehicleName.trim(),
    vehicleNumber: body.vehicleNumber.trim(),
    type: body.type.trim(),
    price: body.price,
  };

  vehicles.push(newVehicle);

  res.status(201).json({
    message: "Vehicle added successfully",
    vehicle: newVehicle,
  });
});

// PUT /vehicles/:id — Update vehicle details
app.put("/vehicles/:id", (req, res) => {
  const id = parseVehicleId(req.params.id);
  if (id === null) {
    return res.status(400).json({ error: "Invalid vehicle ID" });
  }

  const index = vehicles.findIndex((v) => v.id === id);
  if (index === -1) {
    return res.status(404).json({ error: `Vehicle with ID ${id} not found` });
  }

  const body = req.body ?? {};
  const validationError = validateVehicleBody(body, false);
  if (validationError) {
    return res.status(400).json({ error: validationError });
  }

  vehicles[index] = {
    id,
    vehicleName: body.vehicleName.trim(),
    vehicleNumber: body.vehicleNumber.trim(),
    type: body.type.trim(),
    price: body.price,
  };

  res.status(200).json({
    message: "Vehicle updated successfully",
    vehicle: vehicles[index],
  });
});

// DELETE /vehicles/:id — Delete a vehicle
app.delete("/vehicles/:id", (req, res) => {
  const id = parseVehicleId(req.params.id);
  if (id === null) {
    return res.status(400).json({ error: "Invalid vehicle ID" });
  }

  const index = vehicles.findIndex((v) => v.id === id);
  if (index === -1) {
    return res.status(404).json({ error: `Vehicle with ID ${id} not found` });
  }

  const [deletedVehicle] = vehicles.splice(index, 1);

  res.status(200).json({
    message: "Vehicle deleted successfully",
    vehicle: deletedVehicle,
  });
});

// Fallback for invalid routes (Express 4 & 5 compatible)
app.use((req, res) => {
  res.status(404).json({ error: "404 Not Found: Invalid route" });
});

app.listen(PORT, () => {
  console.log(`Express Server running at http://localhost:${PORT}`);
});
