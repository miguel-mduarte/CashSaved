"use client"

import * as React from "react"
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { cn } from "@/lib/utils"

type DatePickerProps = {
  id?: string
  name?: string
  defaultValue?: string
  placeholder?: string
  onChange?: (value: string) => void
}

const weekdayLabels = ["D", "S", "T", "Q", "Q", "S", "S"]

const monthFormatter = new Intl.DateTimeFormat("pt-BR", {
  month: "long",
  year: "numeric",
})

const displayFormatter = new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
})

function toDateValue(date: Date) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, "0")
  const day = String(date.getDate()).padStart(2, "0")

  return `${year}-${month}-${day}`
}

function parseDateValue(value?: string) {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return null
  }

  const [year, month, day] = value.split("-").map(Number)
  const date = new Date(year, month - 1, day)

  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null
  }

  return date
}

function getCalendarDays(monthDate: Date) {
  const year = monthDate.getFullYear()
  const month = monthDate.getMonth()
  const firstDay = new Date(year, month, 1)
  const start = new Date(year, month, 1 - firstDay.getDay())

  return Array.from({ length: 42 }, (_, index) => {
    const date = new Date(start)
    date.setDate(start.getDate() + index)
    return date
  })
}

export function DatePicker({
  id,
  name,
  defaultValue = "",
  placeholder = "Selecione uma data",
  onChange,
}: DatePickerProps) {
  const initialDate = parseDateValue(defaultValue)
  const [open, setOpen] = React.useState(false)
  const [value, setValue] = React.useState(defaultValue)
  const [monthDate, setMonthDate] = React.useState(initialDate ?? new Date())

  const selectedDate = parseDateValue(value)
  const calendarDays = getCalendarDays(monthDate)

  function moveMonth(offset: number) {
    setMonthDate(
      new Date(monthDate.getFullYear(), monthDate.getMonth() + offset, 1)
    )
  }

  function selectDate(date: Date) {
    const nextValue = toDateValue(date)
    setValue(nextValue)
    setMonthDate(date)
    setOpen(false)
    onChange?.(nextValue)
  }

  return (
    <>
      {name ? (
        <input type="hidden" name={name} value={value} readOnly />
      ) : null}
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            id={id}
            type="button"
            variant="outline"
            className={cn(
              "w-full justify-start bg-input/50 px-3 text-left font-normal",
              !selectedDate && "text-muted-foreground"
            )}
          >
            <CalendarDays className="size-4 text-muted-foreground" />
            <span>
              {selectedDate ? displayFormatter.format(selectedDate) : placeholder}
            </span>
          </Button>
        </PopoverTrigger>
        <PopoverContent align="start">
          <div className="flex items-center justify-between gap-2">
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              onClick={() => moveMonth(-1)}
              aria-label="Mês anterior"
            >
              <ChevronLeft className="size-4" />
            </Button>
            <div className="text-sm font-medium capitalize">
              {monthFormatter.format(monthDate)}
            </div>
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              onClick={() => moveMonth(1)}
              aria-label="Próximo mês"
            >
              <ChevronRight className="size-4" />
            </Button>
          </div>

          <div className="mt-4 grid grid-cols-7 gap-1 text-center text-xs text-muted-foreground">
            {weekdayLabels.map((label, index) => (
              <div key={`${label}-${index}`} className="py-1">
                {label}
              </div>
            ))}
          </div>

          <div className="mt-1 grid grid-cols-7 gap-1">
            {calendarDays.map((date) => {
              const dateValue = toDateValue(date)
              const isSelected = value === dateValue
              const isCurrentMonth = date.getMonth() === monthDate.getMonth()

              return (
                <Button
                  key={dateValue}
                  type="button"
                  variant={isSelected ? "default" : "ghost"}
                  size="icon-sm"
                  className={cn(
                    "size-8 rounded-2xl text-sm",
                    !isCurrentMonth && "text-muted-foreground opacity-50"
                  )}
                  onClick={() => selectDate(date)}
                >
                  {date.getDate()}
                </Button>
              )
            })}
          </div>
        </PopoverContent>
      </Popover>
    </>
  )
}
