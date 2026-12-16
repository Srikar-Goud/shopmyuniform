import Cart from "../models/Cart.js";
import Product from "../models/Product.js";

const getOrCreateCart = async (userId) => {
  return Cart.findOneAndUpdate(
    { user: userId },
    { $setOnInsert: { items: [] } },
    { upsert: true, returnDocument: "after" },
  );
};

export const getCart = async (req, res, next) => {
  try {
    const cart = await getOrCreateCart(req.user.id);
    const populated = await cart.populate("items.product", "name images price sizes school colour category");
    res.json({ cart: populated });
  } catch (err) {
    next(err);
  }
};

export const addToCart = async (req, res, next) => {
  try {
    const { productId, size, quantity = 1 } = req.body;
    if (
      typeof productId !== "string" ||
      !/^[a-f0-9]{24}$/i.test(productId) ||
      typeof size !== "string" ||
      !size ||
      !Number.isSafeInteger(quantity) ||
      quantity < 1
    ) {
      return res.status(400).json({ message: "Invalid product, size or quantity" });
    }

    const product = await Product.findOne({ _id: productId, isActive: true }).lean();
    if (!product) return res.status(404).json({ message: "Product not found" });

    const sizeEntry = product.sizes.find((s) => s.label === size);
    if (!sizeEntry)
      return res.status(400).json({ message: `Size ${size} is not available for this product` });
    if (sizeEntry.stock < quantity) {
      return res.status(400).json({ message: `Only ${sizeEntry.stock} unit(s) left in size ${size}` });
    }

    const cart = await getOrCreateCart(req.user.id);
    const existing = cart.items.find((i) => i.product.equals(productId) && i.size === size);

    if (existing) {
      if (existing.quantity + quantity > sizeEntry.stock) {
        return res.status(409).json({ message: "Not enough stock for that quantity" });
      }
      existing.quantity += quantity;
    } else {
      cart.items.push({
        product: productId,
        colour: product.colour,
        size,
        quantity,
        priceAtAdd: product.price,
      });
    }

    await cart.save();
    const populated = await cart.populate("items.product", "name images price sizes school colour category");
    res.json({ cart: populated });
  } catch (err) {
    next(err);
  }
};

export const updateCartItem = async (req, res, next) => {
  try {
    const { itemId } = req.params;
    const { quantity } = req.body;

    const cart = await getOrCreateCart(req.user.id);
    const item = cart.items.id(itemId);
    if (!item) return res.status(404).json({ message: "Cart item not found" });

    if (!Number.isSafeInteger(quantity) || quantity < 0) {
      return res.status(400).json({ message: "Invalid quantity" });
    }
    if (quantity === 0) {
      item.deleteOne();
    } else {
      const available = await Product.exists({
        _id: item.product,
        isActive: true,
        sizes: { $elemMatch: { label: item.size, stock: { $gte: quantity } } },
      });
      if (!available) return res.status(409).json({ message: "Insufficient stock" });
      item.quantity = quantity;
    }

    await cart.save();
    const populated = await cart.populate("items.product", "name images price sizes school colour category");
    res.json({ cart: populated });
  } catch (err) {
    next(err);
  }
};

export const removeCartItem = async (req, res, next) => {
  try {
    const { itemId } = req.params;
    const cart = await getOrCreateCart(req.user.id);
    const item = cart.items.id(itemId);
    if (item) item.deleteOne();
    await cart.save();
    const populated = await cart.populate("items.product", "name images price sizes school colour category");
    res.json({ cart: populated });
  } catch (err) {
    next(err);
  }
};
