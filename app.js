const express = require('express');
const cors = require('cors');

const app = express();
const path = require('path');


const cookieParser = require('cookie-parser');
const authRoutes = require('./routes/auth.routes');
const categoryRoutes = require('./routes/inventory/category.routes');
const productRoutes = require('./routes/inventory/product.routes');
const companyRoutes = require('./routes/company.routes');
const attributeRoutes = require('./routes/inventory/attributes.routes');
const inventoryRoutes = require('./routes/inventory/inventory.routes');
const supplierRoutes = require('./routes/inventory/supplier.routes');
const patientRoutes = require('./routes/patient.routes');


app.use((req, res, next) => {
  console.log(`${req.method} ${req.url}`);
  next();
});
app.use(cookieParser());
app.use(cors({
  origin: "http://localhost:5173", 
  credentials: true,               
  methods: ["GET", "POST", "PUT","PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"]
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ limit: '10mb', extended: true }));
app.use(express.json());
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));


app.use('/v1', authRoutes);
app.use('/v1/c/inventory/suppliers', supplierRoutes);
app.use('/v1/c/inventory/category/', categoryRoutes);
app.use('/v1/c/inventory/products', productRoutes);
app.use('/v1/c/company', companyRoutes);
app.use('/v1/c/inventory/product/attributes', attributeRoutes);  
app.use('/v1/c/inventory', inventoryRoutes);  
app.use('/v1/c/patients', patientRoutes);  


module.exports = app;