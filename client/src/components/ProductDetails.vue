<template>
  <section class="py-12 bg-gray-50">
    <main class="container mx-auto px-4">
      <div v-if="loading" class="animate-pulse space-y-4">
        <div class="h-80 bg-gray-200 rounded-xl"></div>
        <div class="h-8 bg-gray-200 rounded"></div>
        <div class="h-4 bg-gray-200 rounded"></div>
      </div>

      <div v-else-if="error" class="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-center">
        {{ error }}
      </div>

      <div v-else class="grid grid-cols-1 md:grid-cols-3 gap-8">
        <!-- Image -->
        <div class="md:col-span-2 bg-white rounded-2xl shadow p-4">
          <img :src="product.Image" :alt="product.name" class="w-full h-96 object-cover rounded-lg" />
        </div>

        <!-- Details -->
        <aside class="bg-white rounded-2xl shadow p-6">
          <div class="flex items-start justify-between">
            <div>
              <h1 class="text-2xl font-bold text-gray-900">{{ product.name }}</h1>
              <p class="text-sm text-gray-500">{{ product.category }}</p>
            </div>

            <div v-if="product.offer_tag" class="text-xs px-3 py-1 bg-pink-600 text-white rounded-full">{{ product.offer_tag }}</div>
          </div>

          <div class="mt-4">
            <div class="flex items-center gap-2">
              <Icon v-for="i in 5" :key="i" icon="line-md:star-alt-filled" width="18" height="18" :class="i <= Math.round(product.rating) ? 'text-yellow-400' : 'text-gray-300'" />
              <span class="text-sm text-gray-500">({{ product.rating.toFixed(1) }})</span>
            </div>

            <div class="mt-4">
              <div class="text-2xl font-bold text-pink-600">₹{{ (product.price * (1 - product.discount / 100)).toFixed(2) }}</div>
              <div v-if="product.discount > 0" class="text-sm text-gray-500 line-through">₹{{ product.price.toFixed(2) }}</div>
            </div>

            <p class="mt-4 text-gray-600" v-if="product.description">{{ product.description }}</p>

            <div class="mt-6 flex gap-3">
              <button @click="addToCart(product)" class="flex-1 bg-pink-950 text-white py-3 rounded-lg hover:bg-pink-700 transition">
                Add to Cart
              </button>
              <button @click="toggleWishList(product)" class="py-3 px-4 bg-white border rounded-lg hover:bg-pink-50 transition">
                <Icon icon="mdi:heart-outline" width="18" height="18" />
              </button>
            </div>

            <div v-if="product.stock !== undefined" class="mt-4 text-sm text-gray-500">
              <span v-if="product.stock > 0">In stock: {{ product.stock }}</span>
              <span v-else class="text-red-500">Out of stock</span>
            </div>
          </div>
        </aside>

        <!-- Related products (small list) -->
        <section class="md:col-span-3 mt-6">
          <h3 class="text-lg font-semibold mb-4">Related products</h3>
          <ul class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
            <li v-for="rp in related" :key="rp.id" class="bg-white rounded-lg p-3 shadow cursor-pointer" @click="openProduct(rp.id)">
              <img :src="rp.Image" :alt="rp.name" class="w-full h-28 object-cover rounded mb-2" />
              <div class="text-sm font-medium">{{ rp.name }}</div>
              <div class="text-sm text-pink-600 font-semibold">₹{{ (rp.price * (1 - rp.discount/100)).toFixed(2) }}</div>
            </li>
          </ul>
        </section>
      </div>
    </main>
  </section>
</template>

<script setup>
import { ref, onMounted, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import api from '../api/axios.js';
import { useCartStore } from '../stores/cart.js';
import { useWishlistStore } from '../stores/wishlist.js';
import { Icon } from '@iconify/vue';

const route = useRoute();
const router = useRouter();

const product = ref(null);
const related = ref([]);
const loading = ref(true);
const error = ref('');

const cart = useCartStore();
const wishlist = useWishlistStore();

// 👉 fetch single product by id
async function fetchProduct(productId) {
  loading.value = true;
  error.value = '';
  try {
    const res = await api.get(`/products/${productId}`);
    const p = res.data;

    product.value = {
      ...p,
      price: Number(p.price) || 0,
      discount: Number(p.discount) || 0,
      rating: isNaN(Number(p.rating)) ? 4.5 : Number(p.rating),
      Image: p.image_url || p.Image || '',
      category: p.category_name || p.category || '',
      description: p.description || '',
      offer_tag: p.offer_tag || '',
      stock: p.stock,
    };

    // 👉 fetch related products (same category)
    if (product.value.category) {
      const rel = await api.get('/products');
      related.value = rel.data
        .map((r) => ({
          ...r,
          price: Number(r.price) || 0,
          discount: Number(r.discount) || 0,
          rating: isNaN(Number(r.rating)) ? 4.5 : Number(r.rating),
          Image: r.image_url || r.Image || '',
          category: r.category_name || r.category || '',
        }))
        .filter(
          (r) => r.id !== product.value.id && r.category === product.value.category
        )
        .slice(0, 8);
    } else {
      related.value = [];
    }
  } catch (err) {
    console.error('Failed to load product', err);
    error.value = 'Failed to load product';
  } finally {
    loading.value = false;
  }
}

// cart
function addToCart(p) {
  const normalized = {
    id: p.id,
    name: p.name,
    price: p.price,
    image_url: p.Image,
    discount: p.discount,
    rating: p.rating,
    category: p.category,
  };
  cart.addToCart(normalized);
}

// wishlist
function toggleWishList(p) {
  wishlist.addToWishList(p);
}

// 👉 open another product (from related list)
function openProduct(productId) {
  router.push(`/products/${productId}`);
}

// 👉 initial load
onMounted(() => {
  const initialId = Number(route.params.id);
  if (!isNaN(initialId)) {
    fetchProduct(initialId);
  }
});

// 👉 re-run fetch when /products/:id changes while staying on same page
watch(
  () => route.params.id,
  (newId) => {
    const numericId = Number(newId);
    if (!isNaN(numericId)) {
      fetchProduct(numericId);
    }
  }
);
</script>

