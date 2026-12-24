import { ViewTransition } from "react";
import type { Project } from "@/lib/content";

// Objek 3D sesuatu projek. Nama yang sama di laman utama dan halaman case study,
// jadi browser gerakkan dan besarkan objek yang sama bila halaman bertukar.
export default function CaseArt({ project, eager }: { project: Project; eager?: boolean }) {
  if (!project.art) return null;
  return (
    <ViewTransition name={`case-${project.slug}`} share="case-morph" default="none">
      <div className="case-art" data-art={project.art.model}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={`/3d/${project.art.model}.webp`}
          alt={project.art.alt}
          width={1200}
          height={1200}
          loading={eager ? "eager" : "lazy"}
        />
      </div>
    </ViewTransition>
  );
}
