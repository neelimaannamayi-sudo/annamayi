import Link from "next/link";
export default function NotFound() {
  return (
    <div className="container-page py-24 text-center">
      <p className="font-display text-7xl text-chilli/30">404</p>
      <h1 className="mt-4 text-3xl font-medium">This dish isn&rsquo;t on the menu.</h1>
      <Link href="/" className="mt-8 inline-flex h-11 items-center rounded-full bg-ink px-6 font-semibold text-paper">Back home</Link>
    </div>
  );
}
