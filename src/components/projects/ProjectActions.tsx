"use client";

import { useI18n } from "@/components/I18nProvider";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Copy, ExternalLink, MoreHorizontal } from "lucide-react";
import { useRouter } from "next/navigation";
import type { ComponentProps } from "react";
import { toast } from "sonner";
import { ProjectForm } from "./ProjectForm";

interface ProjectActionsProps {
  publicUrl: string;
  project: NonNullable<ComponentProps<typeof ProjectForm>["initialData"]> & {
    isTemplate: boolean;
  };
}

export function ProjectActions({ project, publicUrl }: ProjectActionsProps) {
  const router = useRouter();

  const { t } = useI18n();
  return (
    <div className="flex shrink-0 items-center gap-2">
      <ProjectForm initialData={project} onSuccess={() => router.refresh()} />
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="outline"
            size="icon"
            className="h-9 w-9 border-slate-200 bg-white [@media(pointer:coarse)]:size-11"
            aria-label={t("design.projectMenu")}
          >
            <MoreHorizontal className="h-4 w-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onSelect={async () => {
            try {
              const result = await fetch(`/api/projects/${project.id}/template`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ isTemplate: !project.isTemplate }) })
              if (!result.ok) throw Error()
              router.refresh(); toast.success(t(project.isTemplate ? 'proof.unmarked' : 'proof.marked'))
            } catch { toast.error(t('proof.templateFailed')) }
          }}>{t(project.isTemplate ? 'proof.unmark' : 'proof.mark')}</DropdownMenuItem>
          <DropdownMenuItem
            onSelect={async () => {
              try {
                await navigator.clipboard.writeText(
                  new URL(publicUrl, window.location.origin).href,
                );
                toast.success(t("selection.copied"));
              } catch {
                toast.error(t("common.error"));
              }
            }}
          >
            <Copy className="mr-2 h-4 w-4" />
            {t("design.copyLink")}
          </DropdownMenuItem>
          <DropdownMenuItem asChild>
            <a
              href={publicUrl}
              target="_blank"
              rel="noreferrer"
            >
              <ExternalLink className="mr-2 h-4 w-4" />
              {t("design.openPublic")}
            </a>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
