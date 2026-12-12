import { describe,it,expect } from "vitest";
import { registerSchema, loginSchema, cartItemIdSchema, cartSchema, productSchema, productUpdateSchema, promotionSchema } from "../src/lib/validation";
describe("request validation",()=>{
 it("normalizes registration email",()=>{expect(registerSchema.parse({name:"Alex Smith",email:"ALEX@EXAMPLE.COM",password:"a-very-long-password"}).email).toBe("alex@example.com");});
 it("rejects weak registration passwords",()=>{expect(registerSchema.safeParse({name:"Alex",email:"a@b.com",password:"short"}).success).toBe(false);});
 it("rejects cart quantities above five",()=>{expect(cartSchema.safeParse({variantId:"clxxxxxxxxxxxxxxxxxxxxxxxxx",quantity:99}).success).toBe(false);});
 it("validates cart item removal identifiers",()=>{expect(cartItemIdSchema.safeParse({variantId:"clxxxxxxxxxxxxxxxxxxxxxxxxx"}).success).toBe(true);});
 it("rejects malformed login email",()=>{expect(loginSchema.safeParse({email:"not-email",password:"password"}).success).toBe(false);});
 it("requires size variants for published products",()=>{
  const product={name:"Streetwear Shirt",slug:"streetwear-shirt",description:"A heavyweight everyday streetwear shirt.",category:"Essentials",pricePaise:129900,published:true,images:[{url:"https://images.example/shirt.webp",alt:"Shirt"}]};
  expect(productSchema.safeParse({...product,variants:[{size:"M",stock:8}]}).success).toBe(true);
  expect(productSchema.safeParse({...product,variants:[]}).success).toBe(false);
 });
 it("requires images before publishing products",()=>{
  const product={name:"Streetwear Shirt",slug:"streetwear-shirt",description:"A heavyweight everyday streetwear shirt.",category:"Essentials",pricePaise:129900,published:true,images:[],variants:[{size:"M",stock:8}]};
  expect(productSchema.safeParse(product).success).toBe(false);
 });
 it("accepts only HTTPS or server-uploaded product image URLs",()=>{
  const product={name:"Streetwear Shirt",slug:"streetwear-shirt",description:"A heavyweight everyday streetwear shirt.",category:"Essentials",pricePaise:129900,published:true,variants:[{size:"M",stock:8}]};
  expect(productSchema.safeParse({...product,images:[{url:"/uploads/9f02d9a4-5af8-44ce-8e53-8885cd5733d8.jpg",alt:"Shirt"}]}).success).toBe(true);
  expect(productSchema.safeParse({...product,images:[{url:"file:///private/image.jpg",alt:"Shirt"}]}).success).toBe(false);
 });
 it("rejects duplicate product sizes regardless of letter case",()=>{
  const product={name:"Streetwear Shirt",slug:"streetwear-shirt",description:"A heavyweight everyday streetwear shirt.",category:"Essentials",pricePaise:129900,published:true,images:[{url:"https://images.example/shirt.webp",alt:"Shirt"}],variants:[{size:"M",stock:8},{size:"m",stock:4}]};
  expect(productSchema.safeParse(product).success).toBe(false);
 });
 it("requires the original price to exceed the current price",()=>{
  expect(productUpdateSchema.safeParse({pricePaise:1000,compareAtPaise:900}).success).toBe(true);
  expect(productSchema.safeParse({
   name:"Streetwear Shirt",slug:"streetwear-shirt",description:"A heavyweight everyday streetwear shirt.",
   category:"Essentials",pricePaise:129900,compareAtPaise:120000,published:false,images:[],variants:[]
  }).success).toBe(false);
 });
 it("rejects campaign destinations outside the store",()=>{
  const campaign={title:"Summer edit",description:"",imageUrl:"https://images.example/campaign.webp",imageAlt:"Summer edit",published:true};
  expect(promotionSchema.safeParse({...campaign,href:"/shop?collection=sale"}).success).toBe(true);
  expect(promotionSchema.safeParse({...campaign,href:"//outside.example"}).success).toBe(false);
 });
});