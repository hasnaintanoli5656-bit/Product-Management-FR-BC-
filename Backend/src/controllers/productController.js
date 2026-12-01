import { errorRes, successRes } from "../utils/responseHandler.js";
import Product from "../models/productModel.js";

const createProduct = async (req, res) => {
  try {
    const body = req.body;
    console.log("Body Arahi ha ===> ", body);
    const product = new Product(body);
    await product.save();
    successRes(201, "True", "Product Created Successfully", res, body);
  } catch (error) {
    errorRes(400, "False", error.message, res);
  }
};
const getProduct = async (req, res) => {
  try {
    const products = await Product.find();
    successRes(200, "True", "All Products!", res, products);
  } catch (error) {
    errorRes(400, "False", error.message, res);
  }
};
const updateProduct = async (req, res) => {
  try {
    const products = await Product.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if(!products){
        errorRes(404 , "False" , "Product Not Found" , res)
    }
    successRes(200, "True", "Products Updated Successfully! ", res, products);
  } catch (error) {
    errorRes(400, "False", error.message, res);
  }
};
const deleteProduct = async (req , res) => {
    try {
    const products = await Product.findByIdAndDelete(req.params.id);
    if(!products){
        errorRes(404 , "False" , "Product Not Found" , res)
    }
    successRes(200, "True", "Products Deleted Successfully! ", res);
  } catch (error) {
    errorRes(400, "False", error.message, res);
  }
};

export { createProduct, getProduct, updateProduct, deleteProduct };
