export const DEV_IP = "192.168.18.65";

export const API_URL =
  process.env.EXPO_PUBLIC_API_URL ??
  (__DEV__ ? `http://${DEV_IP}:3000` : "https://api.chance.app");

export const SOCKET_URL = API_URL;

export const INTERESTS = [
  "Music",
  "Travel",
  "Fitness",
  "Food",
  "Books",
  "Movies",
  "Gaming",
  "Art",
  "Photography",
  "Coding",
  "Hiking",
  "Cooking",
  "Dance",
  "Yoga",
  "Sports",
  "Theatre",
  "Coffee",
  "Dogs",
  "Cats",
  "Startups",
];
