"use client";

import {
  getLocalTimeZone,
  parseDateTime,
  toCalendarDateTime,
  today,
  type CalendarDateTime,
  type DateValue,
} from "@internationalized/date";
import {
  Button,
  Calendar,
  CalendarCell,
  CalendarGrid,
  CalendarGridBody,
  CalendarGridHeader,
  CalendarHeaderCell,
  DateInput,
  DatePicker,
  DateSegment,
  Dialog,
  Group,
  Heading,
  Label,
  Popover,
} from "react-aria-components";

const segmentClass =
  "px-0.5 tabular-nums outline-none rounded focus:bg-primary focus:text-primary-foreground";

const KLOKKESLETT_HURTIGVALG = ["08:00", "12:00", "17:00", "18:00", "20:00"];

export function tilDatoVerdi(iso?: string | null): CalendarDateTime | null {
  if (!iso) return null;
  try {
    return parseDateTime(iso.slice(0, 16));
  } catch {
    return null;
  }
}

export function DateTimeField({
  name,
  label,
  required,
  bg = "bg-background",
  value,
  onChange,
  minValue,
  maxValue,
}: {
  name: string;
  label: string;
  required?: boolean;
  bg?: "bg-background" | "bg-surface";
  value: CalendarDateTime | null;
  onChange: (value: CalendarDateTime | null) => void;
  minValue?: DateValue;
  maxValue?: DateValue;
}) {
  return (
    <DatePicker
      name={name}
      granularity="minute"
      hourCycle={24}
      isRequired={required}
      validationBehavior="native"
      value={value}
      minValue={minValue}
      maxValue={maxValue}
      onChange={(v) => {
        // Når et tomt felt får en dato valgt fra kalenderen (f.eks. klikk på "15." for et
        // arrangement uten tidligere klokkeslett), defaulter react-aria klokkeslettet til
        // 00:00 — for et arrangement er 18:00 en langt mer nyttig standard å starte fra.
        if (v && value === null && v.hour === 0 && v.minute === 0) {
          onChange(v.set({ hour: 18, minute: 0 }));
        } else {
          onChange(v);
        }
      }}
      className="flex flex-col gap-1.5"
    >
      <Label className="text-sm font-medium text-foreground/80">{label}</Label>
      <Group
        className={`flex flex-wrap items-center gap-x-2 gap-y-2 rounded-xl ${bg} px-4 py-3 text-base data-focus-within:outline-2 data-focus-within:outline-primary`}
      >
        <DateInput className="flex flex-1 flex-nowrap items-center">
          {(segment) => (
            <DateSegment
              segment={segment}
              className={segment.type === "literal" ? "tabular-nums text-foreground/50" : segmentClass}
            />
          )}
        </DateInput>
        <Button className="glass-30 ml-auto shrink-0 rounded-full bg-primary/10 px-3 py-1.5 text-sm font-medium text-primary">
          Velg
        </Button>
      </Group>
      <Popover className="entering:animate-in entering:fade-in entering:zoom-in-95 exiting:animate-out exiting:fade-out exiting:zoom-out-95 rounded-2xl border border-border bg-surface p-4">
        <Dialog className="outline-none">
          <Calendar>
            <header className="mb-3 flex items-center justify-between">
              <Button
                slot="previous"
                className="glass-30 flex h-9 w-9 items-center justify-center rounded-full text-lg data-[hovered]:bg-primary/10"
              >
                ‹
              </Button>
              <Heading className="text-sm font-semibold" />
              <Button
                slot="next"
                className="glass-30 flex h-9 w-9 items-center justify-center rounded-full text-lg data-[hovered]:bg-primary/10"
              >
                ›
              </Button>
            </header>
            <CalendarGrid className="border-collapse">
              <CalendarGridHeader>
                {(day) => (
                  <CalendarHeaderCell className="pb-2 text-xs font-medium text-foreground/40">
                    {day}
                  </CalendarHeaderCell>
                )}
              </CalendarGridHeader>
              <CalendarGridBody>
                {(date) => (
                  <CalendarCell
                    date={date}
                    className="relative h-9 w-9 cursor-pointer rounded-full text-center text-sm leading-9 outline-none data-[hovered]:bg-primary/10 data-[today]:font-semibold data-[today]:text-primary data-[selected]:bg-primary data-[selected]:font-semibold data-[selected]:text-primary-foreground data-[outside-month]:text-foreground/30 data-[unavailable]:line-through data-[disabled]:cursor-not-allowed data-[disabled]:text-foreground/20 data-[disabled]:hover:bg-transparent after:absolute after:bottom-1 after:left-1/2 after:hidden after:h-1 after:w-1 after:-translate-x-1/2 after:rounded-full after:bg-primary data-[today]:after:block data-[selected]:after:bg-primary-foreground"
                  />
                )}
              </CalendarGridBody>
            </CalendarGrid>
          </Calendar>
          <div className="mt-3 flex flex-wrap gap-1.5 border-t border-border pt-3">
            {KLOKKESLETT_HURTIGVALG.map((klokkeslett) => {
              const [hour, minute] = klokkeslett.split(":").map(Number);
              return (
                <Button
                  key={klokkeslett}
                  onPress={() => {
                    const base = value ?? toCalendarDateTime(today(getLocalTimeZone()));
                    onChange(base.set({ hour, minute }));
                  }}
                  className="rounded-full bg-primary/10 px-3 py-1.5 text-sm font-medium text-primary data-[hovered]:bg-primary/20"
                >
                  {klokkeslett}
                </Button>
              );
            })}
          </div>
        </Dialog>
      </Popover>
    </DatePicker>
  );
}
