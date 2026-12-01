import { ArrowDown, ArrowRight, BadgeCheck, Box, ChevronRight, CircleDollarSign, ShieldCheck, Truck } from 'lucide-react';
import { formatINR } from '../lib/i18n.ts';
import { PlatformSettings, Product } from '../types.ts';
import { ProductArtwork } from './ProductArtwork.tsx';

interface StorefrontHomeProps {
  products: Product[];
  settings: PlatformSettings;
  onLogin: () => void;
  onRegister: () => void;
}

const sampleProducts: Product[] = [
  {
    id: -1, sku: 'BWM-SHOE-001', name: 'Stride Everyday Runner', subtitle: 'Lightweight everyday footwear, built for all-day comfort.',
    category: 'Footwear', subCategory: 'Everyday Shoes', brand: 'B-Mart', hsnCode: '640299', gstRate: 12,
    wholesalePrice: 589, mrp: 999, minOrderQty: 12, unit: 'Pairs', visualType: 'shoe_sport', primaryColor: '#b8d66b',
    tag: 'Bestseller', specsJson: '{}', isActive: true, variants: [],
  },
  {
    id: -2, sku: 'BWM-CYCLE-001', name: 'Trail 26 Mountain Cycle', subtitle: 'A sturdy 26-inch multi-speed cycle for every neighbourhood ride.',
    category: 'Cycles', subCategory: 'Mountain Cycles', brand: 'B-Mart', hsnCode: '871200', gstRate: 12,
    wholesalePrice: 6490, mrp: 8990, minOrderQty: 2, unit: 'Pcs', visualType: 'cycle_mtb', primaryColor: '#ee8055',
    tag: 'Trade favourite', specsJson: '{}', isActive: true, variants: [],
  },
  {
    id: -3, sku: 'BWM-BAG-001', name: 'Campus Daypack', subtitle: 'Durable school/college backpack with multiple compartments.',
    category: 'Bags', subCategory: 'Backpacks', brand: 'B-Mart', hsnCode: '420292', gstRate: 12,
    wholesalePrice: 499, mrp: 899, minOrderQty: 10, unit: 'Pcs', visualType: 'bag_daypack', primaryColor: '#1d4ed8',
    tag: 'New Arrival', specsJson: '{}', isActive: true, variants: [],
  },
];

export function StorefrontHome({ products, settings, onLogin, onRegister }: StorefrontHomeProps) {
  const byCategory = [
    products.find((item) => /footwear|shoe/i.test(item.category)),
    products.find((item) => /cycle/i.test(item.category)),
    products.find((item) => /bag/i.test(item.category)),
  ].filter((item): item is Product => Boolean(item));
  const featured = byCategory.length >= 2 ? byCategory : sampleProducts;

  return (
    <div className="bg-[#f7f6f0] text-[#18251b]">
      <section className="relative overflow-hidden border-b border-[#e7e6dc]">
        <div className="absolute -right-24 -top-28 h-[35rem] w-[35rem] rounded-full bg-[#e5edcc] blur-[1px]" />
        <div className="absolute right-[20%] top-24 h-72 w-72 rounded-full border border-[#d2ddaf]" />
        <div className="relative mx-auto grid max-w-7xl gap-8 px-5 py-12 sm:px-8 md:py-16 lg:grid-cols-[1.05fr_.95fr] lg:items-center lg:gap-16 lg:px-10 lg:py-20">
          <div className="max-w-2xl">
            <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-[#d8dfc2] bg-white/70 px-3.5 py-2 text-[11px] font-semibold uppercase tracking-[.16em] text-[#50613a]">
              <span className="h-2 w-2 rounded-full bg-[#89a34d]" /> Wholesale, made simple
            </div>
            <p className="mt-7 max-w-xl text-base leading-7 text-[#657064] sm:text-lg">
              Shoes for everyday miles. Cycles for the next big ride. Shop direct from B-Mart and grow your store with prices made for trade.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <button onClick={onLogin} className="inline-flex items-center gap-3 rounded-full bg-[#263a2b] px-6 py-3.5 text-sm font-semibold text-white shadow-[0_10px_25px_-14px_#24372a] transition hover:bg-[#344b37]">
                Shop wholesale <ArrowRight className="h-4 w-4" />
              </button>
              <button onClick={onRegister} className="rounded-full px-5 py-3 text-sm font-semibold text-[#334333] transition hover:bg-white/70">Open a trade account</button>
            </div>
            <div className="mt-10 flex flex-wrap items-center gap-x-7 gap-y-3 text-xs text-[#6f7869]">
              <span className="inline-flex items-center gap-2"><BadgeCheck className="h-4 w-4 text-[#79944f]" /> Verified B2B partners</span>
              <span className="inline-flex items-center gap-2"><Truck className="h-4 w-4 text-[#79944f]" /> Ships from Coimbatore</span>
            </div>
          </div>

          <div className="relative mx-auto flex min-h-[340px] w-full max-w-[570px] items-center justify-center sm:min-h-[430px]">
            <div className="absolute inset-x-6 bottom-5 h-14 rounded-[50%] bg-[#dce2cb] blur-2xl" />
            <div className="absolute left-[2%] top-[14%] z-10 w-[47%] rotate-[-8deg] rounded-[1.6rem] border border-white/80 bg-white/80 p-3 shadow-[0_28px_70px_-30px_#55624a] backdrop-blur sm:p-5">
              <div className="h-36 sm:h-52"><ProductArtwork visualType="shoe_sport" colorHex="#8fa54f" /></div>
              <div className="flex items-center justify-between border-t border-[#eceee4] pt-3">
                <div><p className="text-[10px] uppercase tracking-wider text-[#87907f]">Footwear</p><p className="mt-1 text-xs font-semibold sm:text-sm">Everyday runner</p></div>
                <span className="rounded-full bg-[#edf2df] px-2.5 py-1 text-[10px] font-semibold text-[#53673a]">Trade price</span>
              </div>
            </div>
            <div className="absolute right-[1%] top-[27%] z-20 w-[57%] rotate-[5deg] rounded-[1.8rem] border border-white/90 bg-[#fffefa] p-3 shadow-[0_35px_80px_-32px_#4e5b43] sm:p-5">
              <div className="h-44 sm:h-64"><ProductArtwork visualType="cycle_mtb" colorHex="#d98556" /></div>
              <div className="flex items-center justify-between border-t border-[#eceee4] pt-3">
                <div><p className="text-[10px] uppercase tracking-wider text-[#87907f]">Cycles</p><p className="mt-1 text-sm font-semibold sm:text-base">Trail 26 mountain</p></div>
                <ArrowRight className="h-4 w-4 text-[#71854c]" />
              </div>
            </div>
            <div className="absolute bottom-[8%] left-[14%] z-30 rounded-2xl border border-[#e6e8dd] bg-white px-4 py-3 shadow-lg sm:left-[19%]">
              <p className="text-[10px] uppercase tracking-[.14em] text-[#838d7d]">Free freight above</p>
              <p className="mt-1 text-lg font-semibold tracking-tight">{formatINR(settings.freeDeliveryThreshold)}</p>
            </div>
            <div className="absolute right-[4%] top-[7%] h-16 w-16 rounded-full bg-[#d8e5b2] sm:h-24 sm:w-24" />
            <div className="absolute right-[7%] top-[11%] z-10 flex h-10 w-10 items-center justify-center rounded-full bg-[#71884b] text-white sm:right-[9%] sm:top-[13%] sm:h-14 sm:w-14"><ArrowDown className="h-5 w-5 -rotate-45" /></div>
          </div>
        </div>
      </section>

      <section id="trade-promises" className="mx-auto grid max-w-7xl grid-cols-2 gap-px border-b border-[#e6e6dc] bg-[#e6e6dc] sm:grid-cols-4">
        {[
          { icon: ShieldCheck, title: 'Trade verified', detail: 'A partner-first marketplace' },
          { icon: CircleDollarSign, title: 'Clear wholesale rates', detail: 'One price, no surprises' },
          { icon: Box, title: 'Variant-level stock', detail: 'Sizes and colours in view' },
          { icon: Truck, title: 'Tracked delivery', detail: 'From warehouse to shop' },
        ].map(({ icon: Icon, title, detail }) => (
          <div key={title} className="bg-[#fbfaf5] px-5 py-5 sm:px-7 sm:py-7">
            <Icon className="h-5 w-5 text-[#778b50]" />
            <p className="mt-3 text-sm font-semibold">{title}</p>
            <p className="mt-1 text-xs text-[#81877b]">{detail}</p>
          </div>
        ))}
      </section>

      <section id="trade-shop" className="mx-auto max-w-7xl px-5 py-14 sm:px-8 sm:py-20 lg:px-10">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4 sm:mb-10">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[.2em] text-[#829064]">The B-Mart edit</p>
            <h2 className="mt-2 font-display text-3xl font-semibold tracking-[-.04em] sm:text-4xl">Trade favourites</h2>
            <p className="mt-2 text-sm text-[#747c70]">A considered range. Ready for your shelves.</p>
          </div>
          <button onClick={onLogin} className="inline-flex items-center gap-2 text-sm font-semibold text-[#48583b] hover:text-[#758a4e]">View wholesale catalogue <ChevronRight className="h-4 w-4" /></button>
        </div>

        <div className="grid gap-5 md:grid-cols-3">
          {featured.map((product, index) => {
            const stock = product.variants.reduce((sum, variant) => sum + variant.currentStock, 0);
            return (
              <article key={product.id} className="group overflow-hidden rounded-[1.6rem] border border-[#e8e8df] bg-white transition duration-300 hover:-translate-y-1 hover:shadow-[0_24px_60px_-40px_#4c5942]">
                <div className={`relative flex h-[280px] items-center justify-center overflow-hidden sm:h-[340px] ${index === 0 ? 'bg-[#eef0e6]' : 'bg-[#f3eee5]'}`}>
                  <span className="absolute left-5 top-5 z-10 rounded-full bg-white/90 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[.13em] text-[#596a43]">{product.tag || (index === 0 ? 'Everyday essential' : 'Trade favourite')}</span>
                  <div className="h-[78%] w-[78%] transition duration-500 group-hover:scale-105"><ProductArtwork visualType={product.visualType} colorHex={product.primaryColor} /></div>
                  <div className="absolute bottom-4 right-4 rounded-full bg-white/90 px-3 py-1.5 text-[10px] font-medium text-[#737c6e]">{stock ? `${stock} units ready to ship` : 'Wholesale stock'}</div>
                </div>
                <div className="p-5 sm:p-6">
                  <div className="flex items-start justify-between gap-4">
                    <div><p className="text-[10px] font-semibold uppercase tracking-[.18em] text-[#8a927f]">{product.category} · {product.sku}</p><h3 className="mt-2 text-xl font-semibold tracking-[-.025em]">{product.name}</h3><p className="mt-1.5 text-sm text-[#7b8277]">{product.subtitle}</p></div>
                  </div>
                  <div className="mt-5 flex flex-wrap items-end justify-between gap-4 border-t border-[#eff0ea] pt-4">
                    <div><p className="text-[10px] uppercase tracking-[.14em] text-[#8b9285]">Wholesale per {product.unit === 'Pairs' ? 'pair' : 'piece'}</p><div className="mt-1 flex items-baseline gap-2"><span className="text-2xl font-semibold tracking-tight">{formatINR(product.wholesalePrice)}</span><span className="text-xs text-[#a0a59b] line-through">{formatINR(product.mrp)}</span></div><p className="mt-1 text-[11px] text-[#8b9285]">Minimum order {product.minOrderQty} {product.unit.toLowerCase()}</p></div>
                    <button onClick={onLogin} className="inline-flex items-center gap-2 rounded-full bg-[#263a2b] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#42583a]">Order as partner <ArrowRight className="h-3.5 w-3.5" /></button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 pb-16 sm:px-8 sm:pb-20 lg:px-10">
        <div className="flex flex-col justify-between gap-6 rounded-[1.7rem] bg-[#263a2b] px-6 py-8 text-white sm:flex-row sm:items-center sm:px-10 sm:py-9">
          <div><p className="text-[10px] font-semibold uppercase tracking-[.2em] text-[#c4d19c]">Made for independent business</p><h2 className="mt-2 font-display text-2xl font-semibold tracking-[-.03em] sm:text-3xl">Your next bestsellers start here.</h2><p className="mt-2 max-w-xl text-sm leading-6 text-white/65">Apply for a B-Mart trade account to see live sizes, colours and partner-only stock.</p></div>
          <button onClick={onRegister} className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-[#d9e5ad] px-5 py-3 text-sm font-semibold text-[#253329] transition hover:bg-white">Create a trade account <ArrowRight className="h-4 w-4" /></button>
        </div>
      </section>
    </div>
  );
}
