import express from 'express';
import { createProduct, deleteProduct, getProduct, updateProduct } from '../controllers/productController.js';

const productRoute = express.Router();

productRoute.get("/" , getProduct);
productRoute.post("/" , createProduct);
productRoute.put("/:id" , updateProduct);
productRoute.delete("/:id" , deleteProduct);

export default productRoute