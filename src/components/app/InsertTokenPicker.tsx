import { useState } from "react";
import { Database, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { biSearchText, pickBi, type Lang } from "@/lib/bi";
import type { AttestationTokenGroup } from "@/lib/attestations";
import { useI18n } from "@/lib/i18n";

export function InsertTokenPicker({
  groups,
  target,
  onInsert,
}: {
  groups: AttestationTokenGroup[];
  target: Lang;
  onInsert: (key: string) => void;
}) {
  const { lang } = useI18n();
  const ar = lang === "ar";
  const [open, setOpen] = useState(false);

  const choose = (key: string) => {
    onInsert(key);
    setOpen(false);
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-7 gap-1.5 rounded-full border-dashed px-2.5 text-[11px] font-medium"
          aria-label={ar ? "إدراج حقل من النموذج" : "Insérer un champ du modèle"}
        >
          <Sparkles className="size-3.5" />
          {ar ? "إدراج حقل" : "Insérer un champ"}
          <span className="rounded bg-muted px-1 py-0.5 font-mono text-[9px] text-muted-foreground">
            {target === "ar" ? "AR" : "FR"}
          </span>
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        side="bottom"
        className="w-[21rem] max-w-[calc(100vw-2rem)] p-0"
      >
        <Command shouldFilter loop className="rounded-lg">
          <div className="flex items-center gap-1.5 border-b bg-muted/40 px-2 py-1.5 text-[11px] text-muted-foreground">
            <Database className="size-3.5" />
            <span className="truncate">{ar ? "حقول البيانات" : "Champs de données"}</span>
          </div>
          <CommandInput
            placeholder={ar ? "ابحث عن حقل…" : "Rechercher un champ…"}
            className="h-9"
          />
          <CommandList className="max-h-72">
            <CommandEmpty className="px-3 py-6 text-xs">
              {ar ? "لا نتائج." : "Aucun résultat."}
            </CommandEmpty>
            {groups.map((group) => (
              <CommandGroup key={group.id} heading={pickBi(group.label, lang)}>
                {group.options.map((option) => (
                  <CommandItem
                    key={option.key}
                    value={`${option.key} ${biSearchText(option.label)}`}
                    onSelect={() => choose(option.key)}
                    className="items-center gap-2"
                  >
                    <span className="min-w-0 flex-1 truncate">{pickBi(option.label, lang)}</span>
                    <code
                      className="shrink-0 rounded bg-muted px-1 py-0.5 text-[10px] text-muted-foreground"
                      dir="ltr"
                    >
                      {`{{${option.key}}}`}
                    </code>
                  </CommandItem>
                ))}
              </CommandGroup>
            ))}
          </CommandList>
          <div className="flex items-center justify-between border-t px-3 py-1.5 text-[10px] text-muted-foreground">
            <span>{ar ? "يُدرج في موضع المؤشر" : "Inséré à la position du curseur"}</span>
            <span className="font-mono">↵ / Esc</span>
          </div>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
