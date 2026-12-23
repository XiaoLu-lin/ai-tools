import type { ComponentProps } from 'react'
import { cn } from '@/lib/utils'

interface TableProps extends ComponentProps<'table'> {
  /** 外层滚动容器类名；不传时默认只做横向滚动。 */
  containerClassName?: string
}

/** 通用表格基础件（shadcn 结构）：表头/表体/行/单元格分离，sticky 表头由使用方控制。 */
function Table({ className, containerClassName, ...props }: TableProps) {
  return (
    <div className={cn('relative w-full', containerClassName ?? 'overflow-x-auto [scrollbar-width:thin]')}>
      <table
        data-slot="table"
        className={cn('w-full border-collapse text-[12px]', className)}
        {...props}
      />
    </div>
  )
}

function TableHeader({ className, ...props }: ComponentProps<'thead'>) {
  return <thead data-slot="table-header" className={className} {...props} />
}

function TableBody({ className, ...props }: ComponentProps<'tbody'>) {
  return <tbody data-slot="table-body" className={className} {...props} />
}

function TableRow({ className, ...props }: ComponentProps<'tr'>) {
  return (
    <tr
      data-slot="table-row"
      className={cn('border-b border-border last:border-b-0', className)}
      {...props}
    />
  )
}

function TableHead({ className, ...props }: ComponentProps<'th'>) {
  return (
    <th
      data-slot="table-head"
      className={cn('py-1.5 text-left font-medium text-text-2', className)}
      {...props}
    />
  )
}

function TableCell({ className, ...props }: ComponentProps<'td'>) {
  return (
    <td
      data-slot="table-cell"
      className={cn('py-1.5', className)}
      {...props}
    />
  )
}

export { Table, TableHeader, TableBody, TableRow, TableHead, TableCell }
