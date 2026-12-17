import { model, models, Schema, type InferSchemaType } from "mongoose";

const bookingSchema = new Schema(
  {
    customerId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    providerId: {
      type: Schema.Types.ObjectId,
      ref: "Provider",
      required: true,
      index: true,
    },
    scheduledAt: { type: Date, required: true },
    message: { type: String, trim: true, maxlength: 2000, default: "" },
    serviceAddress: { type: String, required: true, trim: true, maxlength: 500 },
    status: {
      type: String,
      enum: ["pending", "accepted", "completed", "rejected", "cancelled"],
      default: "pending",
      required: true,
      index: true,
    },
  },
  { timestamps: true },
);

bookingSchema.index({ customerId: 1, status: 1, createdAt: -1 });
bookingSchema.index({ providerId: 1, status: 1, createdAt: -1 });

export type Booking = InferSchemaType<typeof bookingSchema>;
const BookingModel = models.Booking || model("Booking", bookingSchema);

export default BookingModel;
