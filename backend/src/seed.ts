import "dotenv/config";
import mongoose from "mongoose";

const SEED_USERS = [
  {
    phone: "+51911111111",
    name: "Valentina",
    age: 26,
    gender: "female",
    bio: "Amante del café y las caminatas por la costa verde.",
    relationshipGoal: "long_term",
    personalityTraits: ["extrovert", "adventurous", "empathetic"],
    interests: ["Coffee", "Hiking", "Travel", "Photography"],
    location: "Lima, Perú",
    isOnboarded: true,
  },
  {
    phone: "+51922222222",
    name: "Mateo",
    age: 29,
    gender: "male",
    bio: "Programador de día, guitarrista de noche.",
    relationshipGoal: "casual",
    personalityTraits: ["introvert", "creative", "analytical"],
    interests: ["Coding", "Music", "Movies", "Gaming"],
    location: "Arequipa, Perú",
    isOnboarded: true,
  },
  {
    phone: "+51933333333",
    name: "Camila",
    age: 24,
    gender: "female",
    bio: "Yoga por las mañanas, series por las noches.",
    relationshipGoal: "figuring_out",
    personalityTraits: ["ambivert", "homebody", "spontaneous"],
    interests: ["Yoga", "Books", "Dogs", "Cooking"],
    location: "Cusco, Perú",
    isOnboarded: true,
  },
  {
    phone: "+51944444444",
    name: "Sebastián",
    age: 31,
    gender: "male",
    bio: "Fanático del fútbol y de probar nuevos restaurantes.",
    relationshipGoal: "long_term",
    personalityTraits: ["extrovert", "ambitious", "adventurous"],
    interests: ["Sports", "Food", "Startups", "Dance"],
    location: "Trujillo, Perú",
    isOnboarded: true,
  },
  {
    phone: "+51955555555",
    name: "Renata",
    age: 27,
    gender: "female",
    bio: "Diseñadora, gata y planta enthusiast.",
    relationshipGoal: "casual",
    personalityTraits: ["creative", "empathetic", "introvert"],
    interests: ["Art", "Cats", "Theatre", "Coffee"],
    location: "Lima, Perú",
    isOnboarded: true,
  },
];

async function seed() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("MONGODB_URI is not set in backend/.env");

  await mongoose.connect(uri);
  console.log("Connected to MongoDB, seeding test profiles...");

  for (const profile of SEED_USERS) {
    await mongoose.connection.collection("users").updateOne(
      { phone: profile.phone },
      { $set: profile },
      { upsert: true },
    );
    console.log(`Upserted: ${profile.name} (${profile.phone})`);
  }

  console.log(`\nDone — ${SEED_USERS.length} test profiles seeded.`);
  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
