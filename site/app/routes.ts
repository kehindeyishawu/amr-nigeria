import { index, route, type RouteConfig } from "@react-router/dev/routes";

export default [
  index("routes/home.tsx"),
  route("resistance", "routes/resistance.tsx"),
  route("trends", "routes/trends.tsx"),
  route("comparison", "routes/comparison.tsx"),
  route("gaps", "routes/gaps.tsx"),
  route("methods", "routes/methods.tsx"),
  // A route without a component is a plain file: this one returns XML.
  route("sitemap.xml", "routes/sitemap.ts"),
  route("*", "routes/not-found.tsx"),
] satisfies RouteConfig;
