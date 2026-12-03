import { sql } from './setup.js';

interface SeedReview {
  productId: number;
  customerName: string;
  rating: number;
  comment: string;
  createdAt: string;
}

const kitchenlabReviews: SeedReview[] = [
  // 1044 - Nettoyeur vapeur multifonction Kitchen Lab 1050W – KT-SC-001 (3 avis)
  {
    productId: 1044,
    customerName: 'أمينة - الجزائر العاصمة',
    rating: 5,
    comment: 'ينقي الدهون تاع الكوزينة والفور بالبخار بلا برودوي، عملي بزاف وخفيف في اليد.',
    createdAt: '2026-08-19T10:15:00Z',
  },
  {
    productId: 1044,
    customerName: 'Nabil K. - Oran',
    rating: 4,
    comment: 'Bonne pression à 3 bars pour les joints de carrelage et les vitres. Le câble est un peu juste mais il fait très bien le travail.',
    createdAt: '2026-10-07T15:40:00Z',
  },
  {
    productId: 1044,
    customerName: 'سميرة - قسنطينة',
    rating: 3,
    comment: 'مليح للتنظيف الخفيف والزجاج، بصح الخزان صغير شوية ولازم تعمروا كل مرة في المساحات الكبيرة.',
    createdAt: '2026-11-24T17:10:00Z',
  },

  // 1045 - Batteur électrique à main Kitchen Lab 100W avec 7 vitesses et fonction Pulse (2 avis)
  {
    productId: 1045,
    customerName: 'Yasmine - Blida',
    rating: 4,
    comment: 'Pratique pour la chantilly et les gâteaux du quotidien, les 7 vitesses répondent bien pour le prix.',
    createdAt: '2026-09-11T11:30:00Z',
  },
  {
    productId: 1045,
    customerName: 'خديجة - سطيف',
    rating: 5,
    comment: 'سعرها 2500 دج وتخدم هايل للجينواز والبياض تاع البيض، خفيفة وما تعييش اليد.',
    createdAt: '2026-11-16T14:20:00Z',
  },

  // 1046 - Presse-agrumes électrique KitchenLab 1,2 litre – KT-CJ-004 (2 avis)
  {
    productId: 1046,
    customerName: 'رياض - تيزي وزو',
    rating: 5,
    comment: 'سعة 1.2 لتر تكفي العايلة كامل في الفطور تاع الصباح، يعصر التشيينة مليح وسهل في الغسيل.',
    createdAt: '2026-08-27T09:45:00Z',
  },
  {
    productId: 1046,
    customerName: 'Meriem - Alger',
    rating: 4,
    comment: "Grand bol très pratique pour faire du jus d'orange le matin rapidement. Bon rapport qualité-prix en promo.",
    createdAt: '2026-11-10T16:05:00Z',
  },

  // 1047 - Presse-agrumes électrique Kitchen Lab 40W avec réservoir de 700 ml (1 avis)
  {
    productId: 1047,
    customerName: 'سارة - عنابة',
    rating: 4,
    comment: 'صغير وعملي للاستعمال اليومي، يدور في الجهتين ويخرج العصير كامل من القارص والتشيينة.',
    createdAt: '2026-10-14T12:25:00Z',
  },

  // 1048 - Four multifonction Kitchen Lab 2-en-1 pour pain arabe et pizza 1800W – KT-BM-001 (3 avis)
  {
    productId: 1048,
    customerName: 'Nadia B. - Boumerdès',
    rating: 5,
    comment: "Top pour les pizzas maison et le pain arabe ! Il chauffe vite jusqu'à 230°C et ne colle pas du tout.",
    createdAt: '2026-09-03T18:10:00Z',
  },
  {
    productId: 1048,
    customerName: 'فتيحة - البويرة',
    rating: 5,
    comment: 'يطيب المطلوع والبيتزا في وقت قصير ويحمر من الفوق والتحت، النوافذ الشفافة تعاون باش تراقب الطياب.',
    createdAt: '2026-10-22T13:50:00Z',
  },
  {
    productId: 1048,
    customerName: 'Kamel - Tipaza',
    rating: 4,
    comment: 'Diamètre de 30 cm idéal pour une belle pizza familiale. Les poignées restent froides, très satisfait.',
    createdAt: '2026-11-28T19:30:00Z',
  },

  // 1049 - Machine à café expresso 4-en-1 multi-capsules Kitchen Lab 1400W – KT-CM-005 (3 avis)
  {
    productId: 1049,
    customerName: 'Sofiane M. - Béjaïa',
    rating: 5,
    comment: "Super pratique d'utiliser Nespresso, Dolce Gusto et café moulu sur une seule machine. Bonne mousse avec ses 20 bars.",
    createdAt: '2026-08-31T08:50:00Z',
  },
  {
    productId: 1049,
    customerName: 'إيمان - تلمسان',
    rating: 4,
    comment: 'تسخن بالخف والقهوة تخرج بالكريمة، عجبتني بزاف خاطر تقبل كابسول تاع نيسبرسو ودولسي غوستو.',
    createdAt: '2026-10-09T10:15:00Z',
  },
  {
    productId: 1049,
    customerName: 'Riad - Médéa',
    rating: 3,
    comment: 'Bon café et chauffe rapide, seul bémol le réservoir de 700 ml se vide assez vite si on est plusieurs.',
    createdAt: '2026-11-21T09:05:00Z',
  },

  // 1051 - Machine à café expresso 4-en-1 Kitchen Lab 1050W avec réservoir 1,5 L – KT-CM-001 (2 avis)
  {
    productId: 1051,
    customerName: 'عادل - سكيكدة',
    rating: 5,
    comment: 'ماكينة شابة بالإنوكس والخزان تاع 1.5 لتر كبير، فيها تانيك البوز تاع الحليب باش دير كابوتشينو.',
    createdAt: '2026-09-18T08:30:00Z',
  },
  {
    productId: 1051,
    customerName: 'Lynda - Alger',
    rating: 4,
    comment: 'Le grand réservoir de 1,5 L et le manomètre font la différence. La buse vapeur mousse bien le lait.',
    createdAt: '2026-11-15T11:45:00Z',
  },

  // 1052 - Machine à café expresso 4-en-1 Kitchen Lab avec réservoir à lait intégré 1400W – KT-CM-002 (2 avis)
  {
    productId: 1052,
    customerName: 'Farid Z. - Constantine',
    rating: 5,
    comment: "L'écran tactile et le réservoir à lait automatique préparent un cappuccino impeccable en un clic. Très belle finition.",
    createdAt: '2026-10-25T15:10:00Z',
  },
  {
    productId: 1052,
    customerName: 'مروان - وهران',
    rating: 5,
    comment: 'بزاف هايلة لمحبي اللاتي والكابوتشينو، تحضر الحليب وحدها والقهوة بنينة بزاف، تستاهل سعرها.',
    createdAt: '2026-12-01T14:00:00Z',
  },

  // 1053 - Bouilloire électrique en verre Kitchen Lab 2 litres 1500W – KT-B001 (2 avis)
  {
    productId: 1053,
    customerName: 'سلمى - جيجل',
    rating: 5,
    comment: 'شكلها بالزجاج أنيق في الكوزينة وتغلي 2 لتر ماء بالخف، تفصل وحدها كي يغلي الماء.',
    createdAt: '2026-09-24T17:20:00Z',
  },
  {
    productId: 1053,
    customerName: 'Hicham - Chlef',
    rating: 4,
    comment: 'Grande capacité de 2 L très utile pour le thé et les tisanes en famille. Le verre est plus sain que le plastique.',
    createdAt: '2026-11-12T10:35:00Z',
  },

  // 1054 - Bouilloire électrique Kitchen Lab en inox 1,8 litre 1500W – KT-EK-015 (1 avis)
  {
    productId: 1054,
    customerName: 'Mehdi - Batna',
    rating: 4,
    comment: "Simple, rapide et en inox robuste pour moins de 2500 DA. Fait bouillir l'eau en quelques minutes.",
    createdAt: '2026-10-18T16:50:00Z',
  },

  // 1055 - Blender électrique Kitchen Lab 400W avec bol en verre 1,5L et moulin à café – KT-B-002 (2 avis)
  {
    productId: 1055,
    customerName: 'نسيمة - مستغانم',
    rating: 5,
    comment: 'البلاندر بالزجاج الثقيل ومعاه المطحنة تاع القهوة والتوابل، يرحي مليح والقاعدة ما تزلقش.',
    createdAt: '2026-09-14T13:15:00Z',
  },
  {
    productId: 1055,
    customerName: 'Samir - Bouira',
    rating: 4,
    comment: 'Le bol en verre de 1,5 L ne garde pas les odeurs et le petit moulin inclus est super utile pour les épices.',
    createdAt: '2026-11-19T18:40:00Z',
  },

  // 1056 - Blender multifonction Kitchen Lab 500W avec bol de 2 litres – KT-B-001 (2 avis)
  {
    productId: 1056,
    customerName: 'Lina - Annaba',
    rating: 4,
    comment: 'Grand bol de 2 L et moteur 500W pratique pour les jus et smoothies de toute la famille.',
    createdAt: '2026-10-03T12:10:00Z',
  },
  {
    productId: 1056,
    customerName: 'رشيد - بسكرة',
    rating: 3,
    comment: 'يرحي العصائر والشوربة مليح وحجمو كبير، برك صوت الموتور شوية عالي كي تزيد السرعة.',
    createdAt: '2026-11-26T15:25:00Z',
  },

  // 1057 - Mixeur plongeant multifonction Kitchen Lab 2-en-1 300W – KT-H-016 (1 avis)
  {
    productId: 1057,
    customerName: 'هدى - برج بوعريريج',
    rating: 5,
    comment: '2 في 1 يخدم برا ميكسور وباتور، خفيف وسريع للشوربة والصلصات، ننصح بيه بزاف.',
    createdAt: '2026-11-06T11:55:00Z',
  },
];

async function seedKitchenlabReviews() {
  console.log(`Inserting ${kitchenlabReviews.length} KitchenLab customer reviews...`);

  let inserted = 0;
  for (const rev of kitchenlabReviews) {
    const existing = await sql`
      SELECT id FROM reviews
      WHERE product_id = ${rev.productId}
        AND customer_name = ${rev.customerName}
        AND comment = ${rev.comment}
    `;

    if (existing.length > 0) {
      console.log(`Skipping duplicate review for product ${rev.productId} by ${rev.customerName}`);
      continue;
    }

    await sql`
      INSERT INTO reviews (product_id, customer_name, rating, comment, status, created_at)
      VALUES (${rev.productId}, ${rev.customerName}, ${rev.rating}, ${rev.comment}, 'approved', ${rev.createdAt})
    `;
    inserted++;
  }

  console.log(`Inserted ${inserted} KitchenLab reviews.`);

  const summary = await sql`
    SELECT p.id, p.name, COUNT(r.id)::int AS review_count, ROUND(AVG(r.rating)::numeric, 1) AS avg_rating
    FROM products p
    LEFT JOIN reviews r ON r.product_id = p.id
    LEFT JOIN brands b ON p.brand_id = b.id
    WHERE b.slug = 'kitchenlab-electromenager-algerie'
    GROUP BY p.id, p.name
    ORDER BY p.id
  `;
  console.table(summary);

  await sql.end();
}

seedKitchenlabReviews().catch((err) => {
  console.error('Error seeding KitchenLab reviews:', err);
  process.exit(1);
});
