import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { adminOrResponse } from "@/lib/guards";
import { productSchema } from "@/lib/validation";
import { assertSameOrigin, jsonError, serverError } from "@/lib/http";
import { enforceRateLimit } from "@/lib/rate-limit";
export async function GET(){
 const admin=await adminOrResponse();if(admin instanceof NextResponse)return admin;
 const products=await prisma.product.findMany({include:{images:true,variants:true},orderBy:{createdAt:"desc"}});
 return NextResponse.json({products},{headers:{"Cache-Control":"no-store"}});
}
export async function POST(request:Request){
 try{
  const admin=await adminOrResponse();if(admin instanceof NextResponse)return admin;
  if(!assertSameOrigin(request))return jsonError("Invalid request origin.",403);
  if(!await enforceRateLimit(`admin-product-create:${admin.id}`,20,3600))return jsonError("Product creation limit reached. Try again later.",429);
  const parsed=productSchema.safeParse(await request.json());if(!parsed.success)return jsonError("Invalid product details.",400);
  const {images,variants,...data}=parsed.data;
  const product=await prisma.product.create({data:{
   ...data,
   images:{create:images.map((image,position)=>({...image,position}))},
   variants:{create:variants.map(variant=>({
    ...variant,
    sku:`${data.slug.toUpperCase()}-${variant.size.toUpperCase().replace(/[^A-Z0-9]+/g,"-").replace(/^-|-$/g,"")}`
   }))}
  }});
  return NextResponse.json({product},{status:201});
 }catch(e){
  if(e instanceof Prisma.PrismaClientKnownRequestError&&e.code==="P2002")return jsonError("A product with this slug or one of its size SKUs already exists.",409);
  return serverError(e);
 }
}