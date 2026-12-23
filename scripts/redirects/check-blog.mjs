// Checks the old WordPress blog (eztravelturkey.com/blog/, data/blog-wp/posts.json, not in git): each of its posts answers 301 to the
// new address (/zh/blog/<country>/<post>/) and that page answers 200; the blog home, a category page, the feed and a paging address
// go to the blog hub or the category.
//
//   node scripts/redirects/check-blog.mjs [base]          default base: http://localhost:3100
import { readFileSync } from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '../..');
const base = (process.argv[2] ?? 'http://localhost:3100').replace(/\/$/, '');
const posts = JSON.parse(readFileSync(path.join(root, 'data/blog-wp/posts.json'), 'utf8'));
const table = JSON.parse(readFileSync(path.join(root, 'src/data/redirects-blog.json'), 'utf8'));

const bad = [];
let ok = 0;
let next = 0;
const worker = async () => {
  while (next < posts.length) {
    const post = posts[next++];
    const key = decodeURIComponent(post.slug).trim().toLowerCase();
    const expected = table.posts[key] ?? '/zh/blog/';
    const first = await fetch(base + new URL(post.link).pathname, { redirect: 'manual' });
    const location = first.headers.get('location');
    const target = location ? decodeURIComponent(new URL(location, base).pathname) : '';
    if (first.status !== 301 || target !== expected) {
      bad.push(`${key.slice(0, 40)} -> ${first.status} ${target} (wanted ${expected})`);
      continue;
    }
    const page = await fetch(base + target.split('/').map(encodeURIComponent).join('/'), { redirect: 'manual' });
    if (page.status === 200) {
      ok++;
    } else {
      bad.push(`${target} answers ${page.status}`);
    }
  }
};
await Promise.all(Array.from({ length: 6 }, worker));
console.log(`old blog posts that reach their new page: ${ok} of ${posts.length}`);
bad.slice(0, 10).forEach((b) => console.log('  BAD', b));

let other = 0;
for (const [from, wanted] of [
  ['/blog/', '/zh/blog/'],
  ['/blog/category/turkey-travel-information/', '/zh/blog/turkey/'],
  ['/blog/feed/', '/zh/blog/'],
  ['/blog/page/2/', '/zh/blog/'],
  // this site's own addresses without the /zh prefix
  ['/blog/turkey/', '/zh/blog/turkey/'],
  ['/blog/turkey-greece/', '/zh/blog/turkey-greece/'],
  ['/blog/egypt/%E9%87%91%E5%AD%97%E5%A1%94-pyramids/', '/zh/blog/egypt/金字塔-pyramids/'],
  // a post that was removed in 2026-11 but still has external links (tyaward.com.tw, uptogo.com.tw) goes to the closest live post
  [
    '/blog/%E4%B8%8D%E8%83%BD%E5%B8%B6%E4%BB%80%E9%BA%BC%E9%80%B2%E5%85%A5%E5%9F%83%E5%8F%8A%EF%BC%9F%E9%81%95%E7%A6%81%E7%89%A9%E5%93%81%E5%92%8C%E9%99%90%E5%88%B6%E7%89%A9%E5%93%81/',
    '/zh/blog/egypt/埃及實用旅遊資訊-egypt-travel-tips/',
  ],
  // an external link with the language folder inside the blog path
  [
    '/blog/zh/%E7%89%B9%E6%B4%9B%E4%BC%8A-troy-%E4%B8%96%E7%95%8C%E6%96%87%E5%8C%96%E9%81%BA%E7%94%A2unesco/',
    '/zh/blog/turkey/特洛伊-troy-世界文化遺產unesco/',
  ],
  ['/blog/zh/', '/zh/blog/'],
]) {
  const response = await fetch(base + from, { redirect: 'manual' });
  const to = decodeURIComponent(new URL(response.headers.get('location') ?? '/', base).pathname);
  const good = response.status === 301 && to === wanted;
  console.log(`${good ? 'PASS' : 'FAIL'} ${from} -> ${response.status} ${to}`);
  other += good ? 0 : 1;
}
process.exit(bad.length === 0 && other === 0 ? 0 : 1);
