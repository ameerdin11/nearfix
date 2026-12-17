import { model, models, Schema, type InferSchemaType } from "mongoose";

const userSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 254,
    },
    phone: { type: String, trim: true, maxlength: 20 },
    city: { type: String, trim: true, maxlength: 100 },
    passwordHash: { type: String, required: true, select: false },
    role: {
      type: String,
      enum: ["customer", "provider", "admin"],
      default: "customer",
      required: true,
    },
    status: {
      type: String,
      enum: ["active", "banned"],
      default: "active",
      required: true,
    },
  },
  { timestamps: true },
);

export type User = InferSchemaType<typeof userSchema>;
const UserModel = models.User || model("User", userSchema);

export default UserModel;
