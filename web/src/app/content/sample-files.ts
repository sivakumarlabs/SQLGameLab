/** Two small files that link to each other, for trying the query page without a file of your own. */
export const SAMPLE_FILES: readonly { name: string; text: string }[] = [
  {
    name: 'sales.csv',
    text: `sale_id,sold_on,plant_id,city,quantity,amount,note
1,2026-01-08,1,Port Lumen,2,25.00,
2,2026-01-11,3,Calderra,1,34.50,Gift wrap
3,2026-01-19,2,Port Lumen,4,27.20,
4,2026-01-23,5,Merrow Bay,1,48.00,
5,2026-02-02,1,Calderra,3,37.50,
6,2026-02-06,4,Merrow Bay,6,29.40,School order
7,2026-02-14,3,Port Lumen,2,69.00,Gift wrap
8,2026-02-14,3,Merrow Bay,1,34.50,Gift wrap
9,2026-02-21,2,Calderra,5,34.00,
10,2026-02-27,6,Port Lumen,1,21.75,
11,2026-03-03,1,Merrow Bay,2,25.00,
12,2026-03-09,5,Port Lumen,1,48.00,
13,2026-03-12,4,Calderra,10,49.00,School order
14,2026-03-18,2,Port Lumen,3,20.40,
15,2026-03-20,6,Merrow Bay,2,43.50,
16,2026-03-29,1,Port Lumen,1,12.50,
`,
  },
  {
    name: 'plants.csv',
    text: `id,name,light,price
1,Snake plant,Low,12.50
2,Spider plant,Medium,6.80
3,Moth orchid,Medium,34.50
4,Jade cutting,High,4.90
5,Rubber fig,High,48.00
6,Boston fern,Low,21.75
7,Aloe,High,9.90
`,
  },
];
