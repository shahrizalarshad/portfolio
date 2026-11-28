import type { Metadata } from "next";
import { notFound } from "next/navigation";
import HomePage from "@/components/HomePage";
import { heroVariants } from "@/components/hero-variants";
import Switcher from "@/components/hero-variants/Switcher";

type Props = { params: Promise<{ v: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return heroVariants.map((x) => ({ v: x.id }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { v } = await params;
  const x = heroVariants.find((h) => h.id === v);
  return { title: x ? `Hero ${x.id} · ${x.name}` : "Hero preview" };
}

export default async function HeroPreview({ params }: Props) {
  const { v } = await params;
  const x = heroVariants.find((h) => h.id === v);
  if (!x) notFound();
  const { Component } = x;
  return (
    <>
      <HomePage hero={<Component />} />
      <Switcher current={x.id} />
    </>
  );
}
