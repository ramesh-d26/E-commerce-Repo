const $ = s => document.querySelector(s);
const money = n => '₹' + n.toLocaleString('en-IN');
const cartId = localStorage.getItem('cartId') || (() => {
  const id = crypto.randomUUID(); localStorage.setItem('cartId', id); return id;
})();

async function api(path, method = 'GET', body) {
  const res = await fetch('/api/' + path, {
    method,
    headers: { 'Content-Type': 'application/json', 'X-Cart': cartId },
    body: body && JSON.stringify(body)
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Something went wrong.');
  return data;
}

function toast(text) {
  const t = $('#toast');
  t.textContent = text;
  t.classList.add('show');
  clearTimeout(t._h);
  t._h = setTimeout(() => t.classList.remove('show'), 2000);
}

function renderCart(c) {
  $('#count').textContent = c.count;
  $('#total').textContent = money(c.total);
  const box = $('#cartItems');
  if (!c.items.length) {
    box.innerHTML = '<p class="empty">Your cart is empty. Go find something you love.</p>';
    return;
  }
  box.replaceChildren(...c.items.map(i => {
    const row = document.createElement('div');
    row.className = 'line';
    row.innerHTML = `<span class="emo">${i.emoji}</span>
      <div><strong></strong><br><small>${money(i.price)} each</small></div>
      <div class="qty"><button data-d="-1" aria-label="Less">−</button><span>${i.qty}</span><button data-d="1" aria-label="More">+</button></div>`;
    row.querySelector('strong').textContent = i.name;
    row.querySelectorAll('button').forEach(b => b.onclick = () => change(i.id, +b.dataset.d));
    return row;
  }));
}

async function refreshCart() { renderCart(await api('cart')); }

async function change(id, qty) {
  try { renderCart(await api('cart', 'POST', { id, qty })); }
  catch (e) { toast(e.message); }
}

async function loadProducts() {
  const products = await api('products');
  $('#grid').replaceChildren(...products.map((p, i) => {
    const card = document.createElement('article');
    card.className = 'card';
    card.style.animationDelay = (i * 0.08) + 's';
    card.innerHTML = `<div class="art"></div><span class="tag"></span><h3></h3><p></p>
      <div class="row"><span class="price"></span><button class="add" aria-label="Add to cart">+</button></div>`;
    card.querySelector('.art').textContent = p.emoji;
    card.querySelector('.tag').textContent = p.tag;
    card.querySelector('h3').textContent = p.name;
    card.querySelector('p').textContent = p.desc;
    card.querySelector('.price').textContent = money(p.price);
    card.querySelector('.add').onclick = async e => {
      await change(p.id, 1);
      const b = $('#cartBtn');
      b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump');
      toast(`${p.name} added`);
    };
    return card;
  }));
}

const drawer = $('#drawer');
const openCart = async () => { await refreshCart(); drawer.classList.add('open'); drawer.setAttribute('aria-hidden', 'false'); };
const closeCart = () => { drawer.classList.remove('open'); drawer.setAttribute('aria-hidden', 'true'); $('#msg').textContent = ''; };
$('#cartBtn').onclick = openCart;
$('#closeBtn').onclick = closeCart;
drawer.onclick = e => { if (e.target === drawer) closeCart(); };

$('#checkout').onsubmit = async e => {
  e.preventDefault();
  $('#msg').textContent = '';
  try {
    const order = await api('checkout', 'POST', Object.fromEntries(new FormData(e.target)));
    localStorage.removeItem('cartId');
    location.reload(); // new cart on reload
    toast(`Order ${order.id} placed`);
  } catch (err) { $('#msg').textContent = err.message; }
};

loadProducts();
refreshCart();
