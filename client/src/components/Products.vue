<template>
  <section class="py-12 bg-gray-50" id="products">
    <main class="container mx-auto px-4">
      <!-- Header -->
      <header class="mb-10 text-center">
        <h2 class="text-3xl font-bold text-amber-900">Our Featured Products</h2>
        <p class="text-gray-600 mt-2 max-w-2xl mx-auto">
          Explore our wide range of collections. Choose from categories and find your favorites.
        </p>
      </header>

      <!-- Loading skeleton -->
      <div v-if="loading" class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6 mb-8">
        <div v-for="n in 6" :key="n" class="h-64 rounded-2xl bg-gray-200 animate-pulse"></div>
      </div>

      <!-- Error -->
      <div v-else-if="error" class="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-8 text-center">
        {{ error }}
      </div>

      <!-- Main layout -->
      <section v-else class="grid grid-cols-1 lg:grid-cols-4 gap-8">
        <!-- Sidebar -->
        <aside class="lg:col-span-1 bg-white shadow-md rounded-lg p-6 h-fit">
          <h3 class="font-bold text-lg text-gray-800 mb-4">Categories</h3>
          <ul class="space-y-3">
            <li v-for="cat in categories" :key="cat">
              <button
                @click="selectCategory(cat)"
                :class="[
                  'w-full text-left px-3 py-2 rounded-md transition',
                  selectedCategory === cat ? 'bg-pink-600 text-white shadow' : 'bg-gray-100 text-gray-800 hover:bg-pink-100'
                ]"
              >
                {{ cat }}
              </button>
            </li>
          </ul>
        </aside>

        <!-- Products grid -->
        <section class="lg:col-span-3">
          <div v-if="visibleProducts.length === 0" class="text-center text-gray-500 py-10">
            No products found in this category.
          </div>

          <ul v-else class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
            <li
              v-for="product in visibleProducts"
              :key="product.id"
              class="bg-white rounded-3xl shadow-lg overflow-hidden transition-all duration-300 hover:shadow-2xl hover:-translate-y-1 cursor-pointer"
              @click="openProduct(product.id)"
            >
              <article>
                <figure class="relative">
                  <!-- offer tag -->
                  <div v-if="product.offer_tag" class="absolute top-3 left-0 bg-pink-600 text-white text-xs font-semibold px-3 py-1 rounded-r-full shadow-md z-10">
                    {{ product.offer_tag }}
                  </div>

                  <img :src="product.Image" :alt="product.name" class="w-full h-64 object-cover transition-transform duration-300 hover:scale-105" />

                  <!-- discount badge -->
                  <figcaption v-if="product.discount > 0" class="absolute top-3 right-3 bg-red-500 text-white text-xs font-bold px-2 py-1 rounded-full shadow">
                    -{{ product.discount }}%
                  </figcaption>

                  <!-- wishlist (click stops propagation) -->
                  <button
                    @click.stop="toggleWishList(product)"
                    class="absolute bottom-3 right-3 p-2 bg-white/90 rounded-full shadow-md hover:bg-pink-100 text-gray-700"
                    aria-label="Add to wishlist"
                  >
                    <Icon icon="mdi:heart-outline" width="18" height="18" />
                  </button>
                </figure>

                <section class="p-4">
                  <!-- rating -->
                  <div class="flex items-center mb-2">
                    <Icon
                      v-for="i in 5"
                      :key="i"
                      icon="line-md:star-alt-filled"
                      width="16"
                      height="16"
                      :class="i <= Math.round(product.rating) ? 'text-yellow-400' : 'text-gray-300'"
                    />
                    <span class="text-sm text-gray-500 ml-1">({{ product.rating.toFixed(1) }})</span>
                  </div>

                  <h3 class="text-lg font-semibold text-gray-900 mb-1 truncate">{{ product.name }}</h3>

                  <p v-if="product.description" class="text-sm text-gray-500 mb-3 line-clamp-2">{{ product.description }}</p>

                  <footer class="flex items-center justify-between">
                    <div>
                      <span class="text-lg font-bold text-pink-600">₹{{ (product.price * (1 - product.discount / 100)).toFixed(2) }}</span>
                      <span v-if="product.discount > 0" class="text-sm text-gray-500 line-through ml-2">₹{{ product.price.toFixed(2) }}</span>
                    </div>

                    <button
                      @click.stop="addToCart(product)"
                      class="p-2 bg-pink-950 rounded-full text-white hover:bg-pink-700 transition-colors"
                      aria-label="Add to Cart"
                    >
                      <Icon icon="icon-park-solid:shopping" width="18" height="18" />
                    </button>
                  </footer>
                </section>
              </article>
            </li>
          </ul>
        </section>
      </section>
    </main>
  </section>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import { useRouter, useRoute } from 'vue-router';
import api from '../api/axios.js';
import { useCartStore } from '../stores/cart';
import { useWishlistStore } from '../stores/wishlist';
import { Icon } from '@iconify/vue';

const router = useRouter();
const route = useRoute();

const cart = useCartStore();
const wishlist = useWishlistStore();

const products = ref([]);
const loading = ref(true);
const error = ref('');

const categories = ref([
  'All',
  'Women',
  'Men',
  'Perfume',
  'Footwear',
  'Accessories',
  'Beauty & Skincare',
  'Kids',
  'Sports & Activewear',
  'Winter Wear',
]);

const selectedCategory = ref('All');

const productsPerPage = 9;
const currentSlide = ref(0);

const OFFER_TAGS = [
  'Best Seller','Trending','Limited Time Offer','New Arrival','Hot Deal','Top Rated','Special Discount','Festival Offer'
];

async function fetchProducts() {
  loading.value = true;
  error.value = '';
  try {
    const res = await api.get('/products');
    products.value = res.data.map((p, i) => {
      // safe conversions
      const price = Number(p.price) || 0;
      const discount = Number(p.discount) || 0;
      const rating = Number(p.rating);
      const safeRating = isNaN(rating) ? 4.5 : rating;
      const image = p.image_url || p.Image || '';

      return {
        ...p,
        price,
        discount,
        rating: safeRating,
        Image: image,
        category: p.category_name || p.category || '',
        offer_tag: p.offer_tag || OFFER_TAGS[i % OFFER_TAGS.length],
        description: p.description || '',
      };
    });
  } catch (err) {
    console.error('Error loading products:', err);
    error.value = 'Failed to load products';
  } finally {
    loading.value = false;
  }
}

function selectCategory(cat) {
  selectedCategory.value = cat;
  currentSlide.value = 0;
}

const filteredProducts = computed(() => {
  if (selectedCategory.value === 'All') return products.value;
  return products.value.filter(p => p.category === selectedCategory.value);
});

const visibleProducts = computed(() => {
  const start = currentSlide.value * productsPerPage;
  return filteredProducts.value.slice(start, start + productsPerPage);
});

function addToCart(product) {
  // normalize product for cart store then call
  const normalized = {
    id: product.id,
    name: product.name,
    price: product.price,
    image_url: product.Image,
    discount: product.discount,
    rating: product.rating,
    category: product.category,
  };
  cart.addToCart(normalized);
}

function toggleWishList(product) {
  wishlist.addToWishList(product);
}

function openProduct(productId) {
  router.push({ name: 'ProductDetail', params: { id: productId } });
}

onMounted(async () => {
  await fetchProducts();
  // optional: get category from query
  if (route.query.category) selectedCategory.value = route.query.category;
});
</script>

<style scoped>
/* if you want to clamp lines, ensure line-clamp plugin installed; fallback provided by cropping */
.line-clamp-2 {
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;  
  overflow: hidden;
}
</style>
