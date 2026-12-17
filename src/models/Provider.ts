import { model, models, Schema, Types, type InferSchemaType } from "mongoose";

const availabilitySchema = new Schema(
  {
    dayOfWeek: { type: Number, required: true, min: 0, max: 6 },
    startTime: { type: String, required: true },
    endTime: { type: String, required: true },
    isAvailable: { type: Boolean, default: true },
  },
  { _id: false },
);

const providerSchema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },
    categoryId: {
      type: Schema.Types.ObjectId,
      ref: "Category",
      required: false,
      index: true,
    },
    skills: { type: [String], default: [] },
    bio: { type: String, trim: true, maxlength: 2000 },
    experienceYears: { type: Number, min: 0 },
    price: { type: Number, min: 0 },
    cities: {
      type: [{ type: Schema.Types.ObjectId, ref: "City" }],
      default: [],
      index: true,
    },
    location: {
      type: {
        type: String,
        enum: ["Point"],
        required: false,
      },
      coordinates: {
        type: [Number],
        required: false,
        validate: {
          validator: (coordinates: number[]) =>
            coordinates.length === 2 &&
            coordinates[0] >= -180 &&
            coordinates[0] <= 180 &&
            coordinates[1] >= -90 &&
            coordinates[1] <= 90,
          message: "Location coordinates must be [longitude, latitude].",
        },
      },
    },
    gallery: { type: [String], default: [] },
    availability: { type: [availabilitySchema], default: [] },
    isVerified: { type: Boolean, default: false, index: true },
    ratingAvg: { type: Number, default: 0, min: 0, max: 5 },
    ratingCount: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true },
);

providerSchema.index({ location: "2dsphere" });
providerSchema.index({ categoryId: 1, "cities": 1, isVerified: 1 });
providerSchema.index({ ratingAvg: -1 });
providerSchema.index({ price: 1 });

export type Provider = InferSchemaType<typeof providerSchema>;
export type ProviderLocation = {
  type: "Point";
  coordinates: [number, number];
};
export type ProviderUserId = Types.ObjectId;

const ProviderModel = models.Provider || model("Provider", providerSchema);

export default ProviderModel;
