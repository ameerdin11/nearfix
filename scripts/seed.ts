import { randomBytes } from "node:crypto";
import { loadEnvConfig } from "@next/env";
import bcrypt from "bcryptjs";
import mongoose, { type Types } from "mongoose";
import { connectToDatabase } from "@/lib/db";
import CategoryModel from "@/models/Category";
import CityModel from "@/models/City";
import ProviderModel from "@/models/Provider";
import UserModel from "@/models/User";

type CategorySeed = {
  name: string;
  slug: string;
  description: string;
};

type CitySeed = {
  name: string;
  slug: string;
  province: string;
  latitude: number;
  longitude: number;
};

type ProviderSeed = {
  name: string;
  categorySlug: string;
  citySlug: string;
  experienceYears: number;
  price: number;
};

const categories: CategorySeed[] = [
  { name: "Electrician", slug: "electrician", description: "Electrical repairs and installation." },
  { name: "Plumber", slug: "plumber", description: "Plumbing repairs and installation." },
  { name: "Home Cleaning", slug: "home-cleaning", description: "Home and office cleaning services." },
  { name: "AC & Appliance Repair", slug: "appliance-repair", description: "Air conditioning and appliance repair." },
  { name: "Painter", slug: "painter", description: "Interior and exterior painting services." },
  { name: "Carpenter", slug: "carpenter", description: "Furniture, cabinet, and woodwork services." },
];

const cities: CitySeed[] = [
  { name: "Karachi", slug: "karachi", province: "Sindh", latitude: 24.8607, longitude: 67.0011 },
  { name: "Hyderabad", slug: "hyderabad", province: "Sindh", latitude: 25.396, longitude: 68.3578 },
  { name: "Sukkur", slug: "sukkur", province: "Sindh", latitude: 27.7052, longitude: 68.8574 },
  { name: "Larkana", slug: "larkana", province: "Sindh", latitude: 27.557, longitude: 68.2028 },
  { name: "Nawabshah (Shaheed Benazirabad)", slug: "nawabshah-shaheed-benazirabad", province: "Sindh", latitude: 26.2483, longitude: 68.41 },
  { name: "Mirpur Khas", slug: "mirpur-khas", province: "Sindh", latitude: 25.5276, longitude: 69.0159 },
  { name: "Jacobabad", slug: "jacobabad", province: "Sindh", latitude: 28.2769, longitude: 68.4514 },
  { name: "Shikarpur", slug: "shikarpur", province: "Sindh", latitude: 27.9556, longitude: 68.6382 },
  { name: "Khairpur", slug: "khairpur", province: "Sindh", latitude: 27.5295, longitude: 68.7592 },
  { name: "Dadu", slug: "dadu", province: "Sindh", latitude: 26.7319, longitude: 67.775 },
  { name: "Thatta", slug: "thatta", province: "Sindh", latitude: 24.7461, longitude: 67.924 },
  { name: "Badin", slug: "badin", province: "Sindh", latitude: 24.656, longitude: 68.837 },
  { name: "Ghotki", slug: "ghotki", province: "Sindh", latitude: 28.006, longitude: 69.315 },
  { name: "Tando Allahyar", slug: "tando-allahyar", province: "Sindh", latitude: 25.46, longitude: 68.719 },
  { name: "Tando Muhammad Khan", slug: "tando-muhammad-khan", province: "Sindh", latitude: 25.123, longitude: 68.537 },
  { name: "Sanghar", slug: "sanghar", province: "Sindh", latitude: 26.046, longitude: 68.948 },
  { name: "Umerkot", slug: "umerkot", province: "Sindh", latitude: 25.361, longitude: 69.736 },
  { name: "Kashmore", slug: "kashmore", province: "Sindh", latitude: 28.433, longitude: 69.583 },
  { name: "Jamshoro", slug: "jamshoro", province: "Sindh", latitude: 25.43, longitude: 68.28 },
  { name: "Kotri", slug: "kotri", province: "Sindh", latitude: 25.365, longitude: 68.308 },
  { name: "Matiari", slug: "matiari", province: "Sindh", latitude: 25.597, longitude: 68.447 },
  { name: "Naushahro Feroze", slug: "naushahro-feroze", province: "Sindh", latitude: 26.84, longitude: 68.122 },
  { name: "Mithi (Tharparkar)", slug: "mithi-tharparkar", province: "Sindh", latitude: 24.737, longitude: 69.801 },
  { name: "Kandhkot", slug: "kandhkot", province: "Sindh", latitude: 28.24, longitude: 69.18 },
  { name: "Daharki", slug: "daharki", province: "Sindh", latitude: 28.465, longitude: 69.687 },
  { name: "Mehar", slug: "mehar", province: "Sindh", latitude: 27.18, longitude: 67.82 },
  { name: "Sehwan", slug: "sehwan", province: "Sindh", latitude: 26.417, longitude: 67.861 },
  { name: "Rohri", slug: "rohri", province: "Sindh", latitude: 27.69, longitude: 68.9 },
  { name: "Moro", slug: "moro", province: "Sindh", latitude: 26.66, longitude: 68 },
  { name: "Tando Adam", slug: "tando-adam", province: "Sindh", latitude: 25.768, longitude: 68.662 },
  { name: "Shahdadkot", slug: "shahdadkot", province: "Sindh", latitude: 27.847, longitude: 67.908 },
  { name: "Lahore", slug: "lahore", province: "Punjab", latitude: 31.5204, longitude: 74.3587 },
  { name: "Islamabad", slug: "islamabad", province: "Islamabad Capital Territory", latitude: 33.6844, longitude: 73.0479 },
  { name: "Rawalpindi", slug: "rawalpindi", province: "Punjab", latitude: 33.5651, longitude: 73.0169 },
  { name: "Peshawar", slug: "peshawar", province: "Khyber Pakhtunkhwa", latitude: 34.0151, longitude: 71.5249 },
  { name: "Multan", slug: "multan", province: "Punjab", latitude: 30.1575, longitude: 71.5249 },
];

const providerNames = [
  "Ahsan Ali",
  "Bilal Hussain",
  "Saad Ahmed",
  "Hamza Iqbal",
  "Usman Tariq",
  "Farhan Malik",
  "Danish Raza",
  "Imran Shah",
  "Zain Abbas",
  "Kashif Nawaz",
  "Noman Akhtar",
  "Salman Javed",
  "Rizwan Aslam",
  "Shahid Mehmood",
  "Arslan Qureshi",
  "Faisal Khan",
  "Adnan Yousaf",
  "Waqas Ahmed",
  "Muneeb Rafiq",
  "Tariq Masood",
];

const skillSets: Record<string, string[]> = {
  electrician: ["Home wiring", "Lighting installation", "Circuit repairs"],
  plumber: ["Pipe fitting", "Leak repair", "Bathroom fixtures"],
  "home-cleaning": ["Deep cleaning", "Kitchen cleaning", "Move-in cleaning"],
  "appliance-repair": ["AC repair", "Refrigerator service", "Preventive maintenance"],
  painter: ["Interior painting", "Wall preparation", "Weatherproof coating"],
  carpenter: ["Furniture repair", "Cabinet installation", "Custom woodwork"],
};

const sindhCities = cities.filter((city) => city.province === "Sindh");

const providerSeeds: ProviderSeed[] = providerNames.map((name, index) => {
  const category = categories[index % categories.length];
  const city = sindhCities[index % sindhCities.length];
  return {
    name,
    categorySlug: category.slug,
    citySlug: city.slug,
    experienceYears: 2 + (index % 13),
    price: 800 + (index % 8) * 400,
  };
});

async function seedCatalog() {
  const categoryIds = new Map<string, Types.ObjectId>();
  const cityRecords = new Map<
    string,
    { id: Types.ObjectId; latitude: number; longitude: number }
  >();

  for (const category of categories) {
    const savedCategory = await CategoryModel.findOneAndUpdate(
      { slug: category.slug },
      { $setOnInsert: { ...category, isActive: true } },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    );
    if (!savedCategory) {
      throw new Error(`Could not seed category "${category.slug}".`);
    }
    categoryIds.set(category.slug, savedCategory._id);
  }

  for (const city of cities) {
    const savedCity = await CityModel.findOneAndUpdate(
      { name: city.name, province: city.province },
      {
        $set: {
          slug: city.slug,
          isActive: true,
        },
        $setOnInsert: {
          name: city.name,
          province: city.province,
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true, runValidators: true },
    );
    if (!savedCity) {
      throw new Error(`Could not seed city "${city.slug}".`);
    }
    cityRecords.set(city.slug, {
      id: savedCity._id,
      latitude: city.latitude,
      longitude: city.longitude,
    });
  }

  return { categoryIds, cityRecords };
}

async function seedProviders(
  categoryIds: Map<string, Types.ObjectId>,
  cityRecords: Map<string, { id: Types.ObjectId; latitude: number; longitude: number }>,
) {
  for (const [index, providerSeed] of providerSeeds.entries()) {
    const email = `seed-provider-${String(index + 1).padStart(2, "0")}@khidmathub.example`;
    const passwordHash = await bcrypt.hash(randomBytes(32).toString("hex"), 12);
    const user = await UserModel.findOneAndUpdate(
      { email },
      {
        $setOnInsert: {
          name: providerSeed.name,
          email,
          passwordHash,
          role: "provider",
          status: "active",
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    );
    if (!user) {
      throw new Error(`Could not seed provider account "${email}".`);
    }

    const categoryId = categoryIds.get(providerSeed.categorySlug);
    const city = cityRecords.get(providerSeed.citySlug);
    if (!categoryId || !city) {
      throw new Error("Seed category or city lookup failed.");
    }

    const skills = skillSets[providerSeed.categorySlug];
    const latitude = city.latitude + (Math.random() - 0.5) * 0.004;
    const longitude = city.longitude + (Math.random() - 0.5) * 0.004;
    await ProviderModel.findOneAndUpdate(
      { userId: user._id },
      {
        $set: {
          categoryId,
          skills,
          bio: `${providerSeed.name} provides reliable ${providerSeed.categorySlug.replaceAll("-", " ")} services in ${providerSeed.citySlug}.`,
          experienceYears: providerSeed.experienceYears,
          price: providerSeed.price,
          cities: [city.id],
          location: {
            type: "Point",
            coordinates: [longitude, latitude],
          },
          availability: [1, 2, 3, 4, 5, 6].map((dayOfWeek) => ({
            dayOfWeek,
            startTime: "09:00",
            endTime: "18:00",
            isAvailable: true,
          })),
          isVerified: true,
        },
      },
      {
        upsert: true,
        new: true,
        setDefaultsOnInsert: true,
        runValidators: true,
      },
    );
  }
}

async function seedAdmin() {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  if (!email && !password) {
    return;
  }
  if (!email || !password || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error(
      "Set both ADMIN_EMAIL and ADMIN_PASSWORD to seed an administrator.",
    );
  }
  if (password.length < 12) {
    throw new Error("ADMIN_PASSWORD must contain at least 12 characters.");
  }

  const passwordHash = await bcrypt.hash(password, 12);
  await UserModel.findOneAndUpdate(
    { email },
    {
      $set: {
        name: "NearFix Admin",
        email,
        passwordHash,
        role: "admin",
        status: "active",
      },
    },
    { upsert: true, returnDocument: "after", runValidators: true },
  );
  console.log("Seeded configured admin account.");
}

async function main() {
  if (!process.argv.includes("--confirm")) {
    throw new Error(
      "This command writes demo records to MongoDB. Re-run with `npm run seed -- --confirm`.",
    );
  }

  loadEnvConfig(process.cwd());
  await connectToDatabase();

  try {
    const { categoryIds, cityRecords } = await seedCatalog();
    await seedProviders(categoryIds, cityRecords);
    await seedAdmin();
    console.log(
      `Seed complete: ${categories.length} categories, ${cities.length} cities (${sindhCities.length} in Sindh), and ${providerSeeds.length} demo providers.`,
    );
  } finally {
    await mongoose.disconnect();
  }
}

main().catch((error: unknown) => {
  console.error("Seed failed.", error);
  process.exitCode = 1;
});
