import Link from "next/link";
import blogPosts from "../data/blog-posts.json";

type Post = { slug: string; title: string; excerpt: string; category: string; active: boolean };

/**
 * Guides that go with a program page, matched by category. With none to show yet
 * it falls back to a single link to the guides hub, so every program page links
 * into the guides either way.
 */
export default function RelatedGuides({ categories }: { categories: string[] }) {
  const posts = (blogPosts as Post[]).filter(
    (post) => post.active && categories.includes(post.category),
  );

  return (
    <section className="border-t border-slate-100 py-16" aria-labelledby="related-guides">
      <h2 id="related-guides" className="text-3xl font-semibold text-slate-950">
        Free guides
      </h2>
      {posts.length > 0 ? (
        <ul className="mt-6 grid gap-4 md:grid-cols-2">
          {posts.map((post) => (
            <li key={post.slug}>
              <Link
                href={`/guides/${post.slug}`}
                className="group block h-full rounded-2xl border border-slate-200/70 bg-white p-6 shadow-sm transition hover:shadow-md"
              >
                <p className="text-lg font-semibold text-slate-950 transition-colors group-hover:text-blue-700">
                  {post.title}
                </p>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{post.excerpt}</p>
              </Link>
            </li>
          ))}
        </ul>
      ) : null}
      <p className="mt-6 text-sm text-slate-600">
        <Link
          href="/guides"
          className="font-semibold text-blue-700 underline decoration-current/30 underline-offset-2 hover:decoration-current"
        >
          Browse all guides
        </Link>{" "}
        written by our tutors.
      </p>
    </section>
  );
}
