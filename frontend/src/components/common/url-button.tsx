import { IconArrowRight } from "@tabler/icons-react";
import Link from "next/link";

 

export default function UrlButton({ url, href, label = 'View All Tours' }) {
  const linkUrl = url || href || '/tours';

  return (
     <div className="flex items-center gap-2">
         <Link
            href={linkUrl}
            className="group ml-2 inline-flex items-center gap-1 text-sm font-semibold text-primary"
          >
            <span className="relative inline-flex h-[18px] w-[18px] overflow-hidden">
              <IconArrowRight
                size={18}
                className="absolute inset-0 transition-all duration-300 ease-out group-hover:-translate-x-6 group-hover:opacity-0"
              />
              
            </span>

            <span className="relative overflow-hidden">
              {label}
              <span className="absolute inset-x-0 -bottom-0.5 h-px origin-center scale-x-0 bg-primary transition-transform duration-300 ease-out group-hover:scale-x-100" />
            </span>

            <span className="relative inline-flex h-[18px] group-hover:w-[18px] transition-all duration-300 ease-out overflow-hidden">
              
              <IconArrowRight
                size={18}
                className="absolute inset-0 translate-x-6 opacity-0 transition-all duration-300 ease-out group-hover:translate-x-0 group-hover:opacity-100"
              />
            </span>
          </Link>
        </div>
  )
}
