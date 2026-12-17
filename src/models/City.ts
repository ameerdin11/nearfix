import { model, models, Schema, type InferSchemaType } from "mongoose";

const citySchema = new Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    province: { type: String, required: true, trim: true, maxlength: 100 },
    isActive: { type: Boolean, default: true, index: true },
  },
  { timestamps: true },
);

export type City = InferSchemaType<typeof citySchema>;
const CityModel = models.City || model("City", citySchema);

export default CityModel;
