import { Link } from "react-router";

export const meta = () => [
  { title: "Page not found | Antibiotic resistance in Nigeria" },
  { name: "robots", content: "noindex" },
];

export default function NotFound() {
  return (
    <div className="py-20">
      <h1 className="text-4xl font-bold">No growth on this plate</h1>
      <p className="mt-4 text-lg text-muted">There is no page at this address.</p>
      <p className="mt-6">
        <Link className="link" to="/">
          Go to the main findings
        </Link>
      </p>
    </div>
  );
}
