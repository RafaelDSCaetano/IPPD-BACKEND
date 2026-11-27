import { Injectable, NotFoundException } from '@nestjs/common';
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';

export interface Product {
  id: number;
  nome: string;
  preco: number;
  categoria: string;
  estoque: number;
}

@Injectable()
export class ProductsService {
  private readonly filePath = join(
    process.cwd(),
    'data',
    'products.json',
  );

  private writeQueue: Promise<void> = Promise.resolve();

  private async readProducts(): Promise<Product[]> {
    const content = await readFile(this.filePath, 'utf-8');
    return JSON.parse(content) as Product[];
  }

  private async saveProducts(products: Product[]): Promise<void> {
    const content = JSON.stringify(products, null, 2);

    this.writeQueue = this.writeQueue.then(() =>
      writeFile(this.filePath, content, 'utf-8'),
    );

    await this.writeQueue;
  }

  async findAll(): Promise<Product[]> {
    return this.readProducts();
  }

  async findOne(id: number): Promise<Product> {
    const products = await this.readProducts();
    const product = products.find((item) => item.id === id);

    if (!product) {
      throw new NotFoundException('Produto não encontrado');
    }

    return product;
  }

  async create(dto: CreateProductDto): Promise<Product> {
    const products = await this.readProducts();

    const product: Product = {
      id:
        products.length > 0
          ? Math.max(...products.map((item) => item.id)) + 1
          : 1,
      nome: dto.nome,
      preco: dto.preco,
      categoria: dto.categoria,
      estoque: dto.estoque,
    };

    products.push(product);
    await this.saveProducts(products);

    return product;
  }

  async update(id: number, dto: UpdateProductDto): Promise<Product> {
    const products = await this.readProducts();
    const index = products.findIndex((item) => item.id === id);

    if (index === -1) {
      throw new NotFoundException('Produto não encontrado');
    }

    products[index] = {
      id,
      nome: dto.nome,
      preco: dto.preco,
      categoria: dto.categoria,
      estoque: dto.estoque,
    };

    await this.saveProducts(products);

    return products[index];
  }

  async patch(
    id: number,
    dto: Partial<UpdateProductDto>,
  ): Promise<Product> {
    const products = await this.readProducts();
    const index = products.findIndex((item) => item.id === id);

    if (index === -1) {
      throw new NotFoundException('Produto não encontrado');
    }

    products[index] = {
      ...products[index],
      ...dto,
      id,
    };

    await this.saveProducts(products);

    return products[index];
  }

  async remove(id: number): Promise<void> {
    const products = await this.readProducts();
    const filteredProducts = products.filter((item) => item.id !== id);

    if (filteredProducts.length === products.length) {
      throw new NotFoundException('Produto não encontrado');
    }

    await this.saveProducts(filteredProducts);
  }
}
