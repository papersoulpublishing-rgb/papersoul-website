/* This month's reads: twenty already-published books PaperSoul recommends.
   PaperSoul does NOT publish these books. Every book page says so; keep it that way.

   Each month: replace the books (and their authors), then change lineup below.

   Book fields
     slug          unique id used in the address, e.g. book.html#godaan (lowercase, hyphens)
     title         book title, in the script it was published in
     lang          "Hindi" or "English" (the language it is listed under)
     genre         Fiction, Poetry, Drama, Essays, Memoir ...
     author        the slug of an entry in authors
     blurb         one or two sentences for listings
     description   longer text for the book page (array of paragraphs)
     details       label: value pairs shown on the book page; "First published" also appears on the
                   designed cover and title page, and "Recognition" in the pop-up reader
     availability  where a reader can find it
     buyLinks      leave empty: PaperSoul does not sell these books
     cover         path to a cover image you have the right to use; "" uses a designed cover
     coverWord     words printed large on the designed cover
     tone          0 to 5, colour of the designed cover
     featured      true shows it on the homepage (the first three are used)

   Author fields
     slug, name, photo ("" shows initials), place (shown under the name: here, the author's years),
     bio (array of paragraphs), links [{label, url}] */
(() => {
  const where = "Widely available in bookshops and libraries, in several editions.";
  const book = b => ({ availability: where, buyLinks: [], cover: "", featured: false, ...b, coverWord: b.coverWord || b.title });

  window.PS_DATA = {
    /* The month shown on the Home and Books pages. Change it when you swap in the next twenty. */
    lineup: { month: "December", year: "2026" },


    books: [
      /* ---------- By PaperSoul: books we publish (ours: true). Shown first, marked "By PaperSoul". ---------- */
      book({
        slug: "jo-beet-jaata-hai", ours: true, title: "जो बीत जाता है, वो कहाँ जाता है?", coverWord: "जो बीत जाता है, वो कहाँ जाता है?",
        lang: "Hindi", genre: "Poetry", author: "rishabh-srivastava", tone: 6,
        blurb: "Contemporary Hindi poems and reflections on memory, love, loss and time.",
        description: [
          "A collection of contemporary Hindi poetry and reflections on memories, emotions and relationships, and on love, loss and time.",
          "Published by PaperSoul in November 2026."
        ],
        details: { "First published": "November 2026", "Publisher": "PaperSoul", "Format": "Paperback, first edition", "ISBN": "9788199985032" },
        availability: "Available on Flipkart.",
        buy: { label: "Find it on Flipkart", url: "https://www.flipkart.com/jo-beet-jaata-hai-wo-kahaan-hai/p/itmb678eaedbc989?pid=9788199985032" }
      }),

      /* ---------- हिंदी साहित्य और कविता: Hindi literature and poetry ---------- */
      book({
        slug: "godaan", title: "गोदान", lang: "Hindi", genre: "Fiction", author: "premchand", tone: 4, featured: true,
        blurb: "Premchand's last completed novel: the farmer Hori's lifelong wish to own a cow, and the debts that follow it.",
        description: [
          "Hori and his wife Dhaniya work a small plot of land in a north Indian village, crushed between moneylenders, landlords and custom. All Hori wants is a cow of his own, and that wish sets off a chain of debts and compromises.",
          "Alongside the village runs a story of the city's educated classes, so the novel becomes a portrait of a whole society. It is often called the greatest Hindi novel."
        ],
        details: { "First published": "1936" }
      }),
      book({
        slug: "madhushala", title: "मधुशाला", lang: "Hindi", genre: "Poetry", author: "harivansh-rai-bachchan", tone: 0, featured: true,
        blurb: "One hundred and thirty-five quatrains in which the tavern, the wine and the cupbearer become a way of talking about life itself.",
        description: [
          "Written in the rubaai form, Madhushala uses the images of the wine-house to think about longing, faith, mortality and the search for meaning.",
          "Bachchan had translated FitzGerald's Rubaiyat of Omar Khayyam, and its influence is clear. Madhushala became one of the most widely recited Hindi poems of the twentieth century."
        ],
        details: { "First published": "1935" }
      }),
      book({
        slug: "gunahon-ka-devta", title: "गुनाहों का देवता", lang: "Hindi", genre: "Fiction", author: "dharamvir-bharati", tone: 5,
        blurb: "Chander and Sudha in Allahabad: a love that is never spoken aloud, and the price of keeping it silent.",
        description: [
          "Chander is a student close to his professor's family, and to the professor's daughter Sudha. Neither will name what they feel, and Chander's idealism pushes her towards a marriage arranged by others.",
          "Tender and painful, the novel has been read by generations of young Hindi readers and is still among the best-loved love stories in the language."
        ],
        details: { "First published": "1949" }
      }),
      book({
        slug: "raag-darbari", title: "राग दरबारी", lang: "Hindi", genre: "Fiction", author: "shrilal-shukla", tone: 2,
        blurb: "A sharp, very funny satire of power, politics and education in a north Indian village after independence.",
        description: [
          "Ranganath, a research student, goes to stay with his uncle Vaidyaji in the village of Shivpalganj. Vaidyaji controls the college, the cooperative and the village council, and everyone bends around him.",
          "Through its gallery of schemers and hangers-on, the novel became one of the most quoted satires in Hindi."
        ],
        details: { "First published": "1968", Recognition: "Sahitya Akademi Award, 1969" }
      }),
      book({
        slug: "maila-aanchal", title: "मैला आँचल", lang: "Hindi", genre: "Fiction", author: "phanishwar-nath-renu", tone: 1,
        blurb: "Life in a village of Purnia district, Bihar, around independence: the novel that defined the 'regional' novel in Hindi.",
        description: [
          "A young doctor, Prashant, arrives in the village of Maryganj to open a clinic, and through him we meet its castes, factions, songs and hopes in the years around 1947.",
          "Renu's novel has no single hero: the village itself is the subject. It established the aanchalik (regional) novel as a form in Hindi literature."
        ],
        details: { "First published": "1954" }
      }),
      book({
        slug: "kamayani", title: "कामायनी", lang: "Hindi", genre: "Poetry", author: "jaishankar-prasad", tone: 3,
        blurb: "An epic poem of Manu after the great flood, torn between Shraddha (faith) and Ida (reason).",
        description: [
          "Manu, the survivor of a great deluge, meets Shraddha and later Ida, and the poem follows his inner struggle between feeling and intellect.",
          "Its cantos are named after states of mind, such as worry, hope and faith. Kamayani is regarded as the crowning work of the Chhayavad movement in Hindi poetry."
        ],
        details: { "First published": "1936" }
      }),
      book({
        slug: "rashmirathi", title: "रश्मिरथी", lang: "Hindi", genre: "Poetry", author: "ramdhari-singh-dinkar", tone: 4,
        blurb: "The story of Karna from the Mahabharata, retold in seven cantos of ringing, often-recited verse.",
        description: [
          "Dinkar retells the life of Karna, the warrior denied his place by birth, who stays loyal to Duryodhana even when he learns the truth of his origins.",
          "Passages such as Krishna's warning to Duryodhana are still recited across north India, and the poem remains a favourite for reading aloud."
        ],
        details: { "First published": "1952" }
      }),
      book({
        slug: "tamas", title: "तमस", lang: "Hindi", genre: "Fiction", author: "bhisham-sahni", tone: 3,
        blurb: "A few days of communal violence in a Punjab town before Partition, told from many sides.",
        description: [
          "The novel begins when Nathu, a poor tanner, is paid to kill a pig, an act that is used to inflame a town. Over a few days, fear and riots spread to the villages around it.",
          "Sahni drew on what he had witnessed. The novel was adapted by Govind Nihalani into a television film in 1988."
        ],
        details: { Recognition: "Sahitya Akademi Award, 1975" }
      }),
      book({
        slug: "ashadh-ka-ek-din", title: "आषाढ़ का एक दिन", lang: "Hindi", genre: "Drama", author: "mohan-rakesh", tone: 2,
        blurb: "A play about the poet Kalidasa and Mallika, the woman he leaves behind when he goes to the royal court.",
        description: [
          "In a Himalayan village, Kalidasa is called to the court at Ujjayini. Mallika encourages him to go, and the play follows what fame costs them both.",
          "Often called the first modern Hindi play, it remains one of the most performed works of Hindi theatre."
        ],
        details: { "First published": "1958" }
      }),
      book({
        slug: "yama", title: "यामा", lang: "Hindi", genre: "Poetry", author: "mahadevi-varma", tone: 5,
        blurb: "Mahadevi Varma's collected poems of longing, solitude and devotion, from the heart of the Chhayavad movement.",
        description: [
          "Yama brings together poems from Mahadevi Varma's earlier collections, including Nihar, Rashmi, Neerja and Sandhyageet.",
          "Her poems speak to an unseen beloved with a mix of pain and calm. The collection was honoured with the Jnanpith Award."
        ],
        details: { Recognition: "Jnanpith Award, 1982" }
      }),

      /* ---------- English literature ---------- */
      book({
        slug: "the-god-of-small-things", title: "The God of Small Things", lang: "English", genre: "Fiction", author: "arundhati-roy", tone: 2, featured: true,
        blurb: "Twins Estha and Rahel in Ayemenem, Kerala, and the 'Love Laws' that decide who may be loved, and how much.",
        description: [
          "Moving between 1969 and the twins' return as adults, the novel circles a single tragedy in a family in Kerala, and the caste and class lines that made it possible.",
          "Its playful, inventive language made it one of the most celebrated debut novels of its time."
        ],
        details: { "First published": "1997", Recognition: "Booker Prize, 1997" }
      }),
      book({
        slug: "midnights-children", title: "Midnight's Children", lang: "English", genre: "Fiction", author: "salman-rushdie", tone: 0,
        blurb: "Saleem Sinai, born at the stroke of midnight on 15 August 1947, finds his life bound to the story of the nation.",
        description: [
          "Saleem discovers that all the children born in India's first hour of independence have special gifts, and that his own life mirrors the country's history.",
          "Exuberant and sprawling, the novel won the Booker Prize, and later the Booker of Bookers and the Best of the Booker."
        ],
        details: { "First published": "1981", Recognition: "Booker Prize, 1981" }
      }),
      book({
        slug: "a-suitable-boy", title: "A Suitable Boy", lang: "English", genre: "Fiction", author: "vikram-seth", tone: 1,
        blurb: "In early-1950s north India, Mrs Rupa Mehra sets out to find a suitable husband for her daughter Lata.",
        description: [
          "Around Lata's choice between three very different suitors, Seth builds a panorama of four families and of a young nation's politics, religion and law.",
          "One of the longest novels published in English in a single volume, it is warm, funny and hard to put down."
        ],
        details: { "First published": "1993" }
      }),
      book({
        slug: "the-guide", title: "The Guide", lang: "English", genre: "Fiction", author: "r-k-narayan", tone: 4,
        blurb: "Raju, a tourist guide in Malgudi, is mistaken for a holy man, and finds he cannot stop playing the part.",
        description: [
          "Told in two strands, the novel follows Raju's rise and fall with the dancer Rosie, and his later life in a village where people come to him for wisdom.",
          "Gentle, ironic and moving, it was adapted into the 1965 film Guide."
        ],
        details: { "First published": "1958", Recognition: "Sahitya Akademi Award, 1960" }
      }),
      book({
        slug: "train-to-pakistan", title: "Train to Pakistan", lang: "English", genre: "Fiction", author: "khushwant-singh", tone: 3,
        blurb: "Summer 1947 in Mano Majra, a border village where Sikhs and Muslims have always lived side by side.",
        description: [
          "When a train arrives full of the dead, Partition reaches a village that had barely noticed it. A local outlaw, Juggut Singh, and his love for a Muslim girl, Nooran, become central to what happens next.",
          "Short, stark and humane, it remains one of the essential novels of Partition."
        ],
        details: { "First published": "1956" }
      }),
      book({
        slug: "the-inheritance-of-loss", title: "The Inheritance of Loss", lang: "English", genre: "Fiction", author: "kiran-desai", tone: 5,
        blurb: "In Kalimpong, a retired judge, his granddaughter Sai and their cook; in New York, the cook's son Biju.",
        description: [
          "Set during the Gorkhaland unrest of the 1980s, the novel moves between a crumbling house in the Himalayan foothills and the kitchens of New York, where Biju works without papers.",
          "It is a book about migration, colonial hangovers and the hopes people inherit."
        ],
        details: { "First published": "2006", Recognition: "Booker Prize, 2006" }
      }),
      book({
        slug: "pride-and-prejudice", title: "Pride and Prejudice", lang: "English", genre: "Fiction", author: "jane-austen", tone: 1,
        blurb: "Elizabeth Bennet and Mr Darcy misjudge each other, and slowly learn better.",
        description: [
          "With five daughters and no sons to inherit, the Bennet family needs good marriages. Elizabeth, the sharpest of them, refuses to marry for anything less than respect and love.",
          "Witty and exact, it is one of the most loved novels in English."
        ],
        details: { "First published": "1813" }
      }),
      book({
        slug: "jane-eyre", title: "Jane Eyre", lang: "English", genre: "Fiction", author: "charlotte-bronte", tone: 3,
        blurb: "An orphaned governess at Thornfield Hall, her employer Mr Rochester, and the secret the house is keeping.",
        description: [
          "From a harsh childhood to her post at Thornfield, Jane insists on her own dignity and judgement at every step.",
          "First published under the name Currer Bell, it was an immediate success, and its narrator's voice still feels startlingly direct."
        ],
        details: { "First published": "1847" }
      }),
      book({
        slug: "mrs-dalloway", title: "Mrs Dalloway", lang: "English", genre: "Fiction", author: "virginia-woolf", tone: 0,
        blurb: "One day in June 1923 in London, as Clarissa Dalloway prepares to give a party.",
        description: [
          "The novel moves between Clarissa's thoughts and those of Septimus Warren Smith, a veteran of the First World War, whose day runs alongside hers.",
          "Told in flowing streams of thought, it is one of the defining modernist novels."
        ],
        details: { "First published": "1925" }
      }),
      book({
        slug: "gitanjali", title: "Gitanjali: Song Offerings", coverWord: "Gitanjali", lang: "English", genre: "Poetry", author: "rabindranath-tagore", tone: 2,
        blurb: "Tagore's own English prose translations of his Bengali devotional songs.",
        description: [
          "These short prose poems address the divine with intimacy and wonder, finding it in everyday life and nature.",
          "Published in London with an introduction by W. B. Yeats, the book brought Tagore international fame, and he received the Nobel Prize in Literature the following year."
        ],
        details: { "First published": "1912", "Original language": "Bengali, translated by the author", Recognition: "Nobel Prize in Literature to its author, 1913" }
      })
    ],

    authors: [
      { slug: "premchand", name: "प्रेमचंद", photo: "", place: "1880–1936", links: [],
        bio: ["Born Dhanpat Rai Srivastava near Varanasi, Premchand wrote hundreds of short stories and a series of novels, including Nirmala and Godaan.", "He is widely regarded as the founder of modern realist fiction in Hindi and Urdu."] },
      { slug: "harivansh-rai-bachchan", name: "हरिवंशराय बच्चन", photo: "", place: "1907–2003", links: [],
        bio: ["One of the best-loved Hindi poets of the twentieth century, known above all for Madhushala.", "He also translated Shakespeare and the Rubaiyat of Omar Khayyam into Hindi, and wrote a celebrated four-part autobiography."] },
      { slug: "dharamvir-bharati", name: "धर्मवीर भारती", photo: "", place: "1926–1997", links: [],
        bio: ["Novelist, poet and playwright, and for many years editor of the Hindi weekly Dharmyug.", "His works include Gunahon ka Devta, Suraj ka Satvan Ghoda and the verse play Andha Yug."] },
      { slug: "shrilal-shukla", name: "श्रीलाल शुक्ल", photo: "", place: "1925–2011", links: [],
        bio: ["A satirist who spent his working life in the Uttar Pradesh civil service, which he observed with a sharp eye.", "Raag Darbari won the Sahitya Akademi Award, and he later received the Jnanpith Award."] },
      { slug: "phanishwar-nath-renu", name: "फणीश्वरनाथ रेणु", photo: "", place: "1921–1977", links: [],
        bio: ["A pioneer of the regional novel in Hindi, writing about the villages of north-eastern Bihar.", "His story Mare Gaye Gulfam was adapted into the film Teesri Kasam."] },
      { slug: "jaishankar-prasad", name: "जयशंकर प्रसाद", photo: "", place: "1889–1937", links: [],
        bio: ["Poet, playwright and novelist, and one of the four pillars of the Chhayavad movement in Hindi poetry.", "Besides Kamayani, he wrote historical plays such as Chandragupta and Skandagupta."] },
      { slug: "ramdhari-singh-dinkar", name: "रामधारी सिंह 'दिनकर'", photo: "", place: "1908–1974", links: [],
        bio: ["Remembered as a Rashtrakavi, a national poet, for verse of great force and patriotism.", "He received the Jnanpith Award for Urvashi, and wrote the study Sanskriti ke Char Adhyay."] },
      { slug: "bhisham-sahni", name: "भीष्म साहनी", photo: "", place: "1915–2003", links: [],
        bio: ["Novelist, short-story writer and playwright, born in Rawalpindi.", "Tamas won the Sahitya Akademi Award. He was the brother of the actor Balraj Sahni."] },
      { slug: "mohan-rakesh", name: "मोहन राकेश", photo: "", place: "1925–1972", links: [],
        bio: ["A leading figure of the Nayi Kahani (New Story) movement and of modern Hindi drama.", "His plays include Ashadh ka Ek Din, Lehron ke Rajhans and Adhe Adhure."] },
      { slug: "mahadevi-varma", name: "महादेवी वर्मा", photo: "", place: "1907–1987", links: [],
        bio: ["Poet, prose writer and educator, and one of the central poets of the Chhayavad movement.", "She received the Jnanpith Award for Yama, and her prose sketches of people and animals are much loved."] },
      { slug: "arundhati-roy", name: "Arundhati Roy", photo: "", place: "Born 1961", links: [],
        bio: ["Novelist and essayist. Her first novel, The God of Small Things, won the Booker Prize in 1997.", "Her second novel, The Ministry of Utmost Happiness, followed twenty years later."] },
      { slug: "salman-rushdie", name: "Salman Rushdie", photo: "", place: "Born 1947", links: [],
        bio: ["Novelist born in Bombay, known for richly inventive fiction.", "Midnight's Children won the Booker Prize in 1981."] },
      { slug: "vikram-seth", name: "Vikram Seth", photo: "", place: "Born 1952", links: [],
        bio: ["Novelist and poet whose work ranges from the verse novel The Golden Gate to A Suitable Boy and An Equal Music."] },
      { slug: "r-k-narayan", name: "R. K. Narayan", photo: "", place: "1906–2001", links: [],
        bio: ["Creator of the fictional town of Malgudi, the setting of most of his novels and stories, beginning with Swami and Friends.", "The Guide won the Sahitya Akademi Award."] },
      { slug: "khushwant-singh", name: "Khushwant Singh", photo: "", place: "1915–2014", links: [],
        bio: ["Novelist, journalist and historian, and a former editor of The Illustrated Weekly of India.", "Besides Train to Pakistan, he wrote A History of the Sikhs."] },
      { slug: "kiran-desai", name: "Kiran Desai", photo: "", place: "Born 1971", links: [],
        bio: ["Her first novel was Hullabaloo in the Guava Orchard. The Inheritance of Loss won the Booker Prize in 2006."] },
      { slug: "jane-austen", name: "Jane Austen", photo: "", place: "1775–1817", links: [],
        bio: ["English novelist of six completed novels, including Sense and Sensibility, Pride and Prejudice and Emma."] },
      { slug: "charlotte-bronte", name: "Charlotte Brontë", photo: "", place: "1816–1855", links: [],
        bio: ["English novelist and poet, the eldest of the three Brontë sisters who survived to adulthood.", "Besides Jane Eyre, she wrote Shirley and Villette."] },
      { slug: "virginia-woolf", name: "Virginia Woolf", photo: "", place: "1882–1941", links: [],
        bio: ["English modernist novelist and essayist, author of Mrs Dalloway, To the Lighthouse and A Room of One's Own.", "With Leonard Woolf she founded the Hogarth Press."] },
      { slug: "rishabh-srivastava", name: "ऋषभ श्रीवास्तव", photo: "", place: "Published by PaperSoul", links: [],
        bio: ["Hindi poet. His collection जो बीत जाता है, वो कहाँ जाता है? was published by PaperSoul in November 2026."] },
      { slug: "rabindranath-tagore", name: "Rabindranath Tagore", photo: "", place: "1861–1941", links: [],
        bio: ["Bengali poet, writer, composer and painter, and in 1913 the first non-European to receive the Nobel Prize in Literature.", "His songs include the national anthems of India and Bangladesh."] }
    ]
  };

  /* For the pop-up: a storyline of four or five lines, and one fun fact. Keep facts verifiable. */
  const more = {
    "jo-beet-jaata-hai": {
      story: "What happens to the moments that pass? This collection of contemporary Hindi poems turns to memory, to the people and feelings we carry, and to love, loss and time. Short, quiet reflections on life, written for anyone who loves Hindi kavita.",
      fact: "The title asks a simple question: where does everything that passes go?" },
    "godaan": {
      story: "Hori, a poor farmer in a north Indian village, wants only one thing: a cow of his own. With his wife Dhaniya he struggles against moneylenders, landlords and custom, and that single wish pulls the family into debt and compromise. Alongside runs a story of the city's educated classes, until the novel becomes a portrait of a whole society.",
      fact: "Premchand died in 1936, the year Godaan was published. It was the last novel he completed." },
    "madhushala": {
      story: "In 135 short quatrains, a tavern, its wine, its cup and its cupbearer become a way of talking about life itself. Longing, faith, mortality and the search for meaning all pass through the wine-house. Every quatrain comes back to the same word, madhushala, which gives the poem its famous rhythm when read aloud.",
      fact: "For a poet who wrote 135 quatrains about wine, Bachchan was famously a teetotaller." },
    "gunahon-ka-devta": {
      story: "Chander, a bright student, is almost part of his professor's family, and closest of all to the professor's daughter, Sudha. Neither will name what they feel. Chander's idealism pushes Sudha towards a marriage arranged by others, and both pay for the silence they chose.",
      fact: "Dharamvir Bharati was only in his early twenties when the novel was published, and it has never gone out of print." },
    "raag-darbari": {
      story: "Ranganath, a research student, goes to rest at his uncle Vaidyaji's in the village of Shivpalganj. Vaidyaji quietly controls the college, the cooperative and the village council, and everyone bends around him. Through a gallery of schemers and hangers-on, the novel turns village politics into sharp, very funny satire.",
      fact: "Shrilal Shukla was himself a government officer in Uttar Pradesh, and knew its offices and villages from the inside." },
    "maila-aanchal": {
      story: "A young doctor, Prashant, arrives in the village of Maryganj to open a clinic in the years around Indian independence. Through his eyes we meet the village's castes, factions, songs, rumours and hopes. There is no single hero: the village itself is the subject of the novel.",
      fact: "Maryganj is modelled on the Purnia region of Bihar, where Renu grew up." },
    "kamayani": {
      story: "After a great flood destroys the world, Manu survives alone. He meets Shraddha, who stands for faith and feeling, and later Ida, who stands for reason. The poem follows Manu's inner struggle between heart and intellect, and his search for a peace that holds both.",
      fact: "Each of its 15 cantos is named after a state of mind, from Chinta (worry) to Anand (bliss)." },
    "rashmirathi": {
      story: "Dinkar retells the life of Karna from the Mahabharata: a great warrior denied his place because of his birth. Befriended by Duryodhana, Karna stays loyal to him even after he learns the truth of his origins. The poem asks what a person is worth, and who gets to decide.",
      fact: "The title roughly means 'charioteer of sunbeams', fitting for Karna, son of the sun god Surya." },
    "tamas": {
      story: "A poor tanner, Nathu, is paid to kill a pig, and the carcass is used to inflame a town on the eve of Partition. Within days, fear and riots spread to the surrounding villages. Sahni shows how ordinary people are drawn into violence, and how quickly a community can turn on itself.",
      fact: "Bhisham Sahni grew up in Rawalpindi, and drew on the riots he witnessed there in 1947." },
    "ashadh-ka-ek-din": {
      story: "In a Himalayan village, the young poet Kalidasa is invited to the royal court at Ujjayini. Mallika, who loves him, urges him to go. Years later he returns, famous and changed, and the play asks what ambition and fame cost the people they leave behind.",
      fact: "The title means 'One day in Ashadh', the month when the monsoon begins; the play opens in the rain." },
    "yama": {
      story: "Yama gathers poems from Mahadevi Varma's four earlier collections: Nihar, Rashmi, Neerja and Sandhyageet. The poems speak to an unseen beloved with longing, pain and a deep calm. Together they trace a lifetime of feeling, written in some of the most musical Hindi of the twentieth century.",
      fact: "Mahadevi Varma is often called 'the modern Meera' for the devotion in her poetry." },
    "the-god-of-small-things": {
      story: "In a small town in Kerala in 1969, twins Estha and Rahel live through a few days that change their family forever. Years later, Rahel returns home to her silent brother. Moving between past and present, the novel circles a single tragedy, and the lines of caste and class that made it possible.",
      fact: "It was Arundhati Roy's first novel. Her second, The Ministry of Utmost Happiness, came twenty years later, in 2017." },
    "midnights-children": {
      story: "Saleem Sinai is born at the stroke of midnight on 15 August 1947, as India becomes independent. He discovers that all the children born in that first hour have special gifts, and that his own life mirrors his country's history. Exuberant and sprawling, it tells India's story through one remarkable family.",
      fact: "Rushdie wrote much of it while working as an advertising copywriter in London." },
    "a-suitable-boy": {
      story: "Mrs Rupa Mehra is determined to find a suitable boy for her daughter Lata. Around Lata's choice between three very different suitors, the novel builds a panorama of four families. Through them it captures a young nation's politics, religion, law and love.",
      fact: "It is set in 1951 and 1952, as India prepares for its first general election." },
    "the-guide": {
      story: "Raju, a railway-station tour guide, falls for Rosie, a dancer trapped in an unhappy marriage, and helps make her a star. His rise ends in a fall and a prison sentence. Released, he shelters in a village temple, where people mistake him for a holy man, and he must decide whether to play the part.",
      fact: "Like many of Narayan's stories, it is set in Malgudi, a South Indian town he invented." },
    "train-to-pakistan": {
      story: "In the summer of 1947, the border village of Mano Majra has barely noticed Partition. Then a train arrives full of the dead. As fear spreads, a local outlaw, Juggut Singh, and his love for a Muslim girl, Nooran, become central to whether the village keeps its humanity.",
      fact: "It was made into a film in 1998, directed by Pamela Rooks." },
    "the-inheritance-of-loss": {
      story: "In a crumbling house in the Himalayan foothills, a retired judge lives with his orphaned granddaughter Sai and their cook, during the Gorkhaland unrest of the 1980s. Far away, the cook's son Biju works without papers in New York kitchens. The novel moves between them, tracing migration, colonial hangovers and the hopes people inherit.",
      fact: "When it won the Booker in 2006, Kiran Desai was 35, then the youngest woman ever to win the prize." },
    "pride-and-prejudice": {
      story: "With five daughters and no son to inherit, the Bennet family needs good marriages. Elizabeth, the sharpest of the sisters, takes an instant dislike to the proud Mr Darcy. As first impressions give way, both must face their own pride and prejudice.",
      fact: "Austen's working title for the novel was First Impressions." },
    "jane-eyre": {
      story: "Orphaned and unloved, Jane survives a harsh childhood and a harsher school. She becomes governess at Thornfield Hall and falls in love with its brooding master, Mr Rochester, until a secret in the house tears them apart. Through it all, Jane insists on her own dignity and judgement.",
      fact: "It first appeared as Jane Eyre: An Autobiography, under the pen name Currer Bell." },
    "mrs-dalloway": {
      story: "Clarissa Dalloway walks through London buying flowers for the party she will give that evening. Her thoughts drift to her past and to the choices she made. Across the city, Septimus Warren Smith, a veteran of the First World War, lives through the same day very differently.",
      fact: "The entire novel takes place on a single day in June 1923." },
    "gitanjali": {
      story: "These short prose poems speak to the divine with intimacy and wonder. Tagore finds it in everyday life, in nature, in waiting and in song. Gentle and luminous, the poems move from longing to joy, and read as one long, quiet conversation.",
      fact: "Gitanjali means 'song offering'. Tagore made the English versions himself." }
  };
  window.PS_DATA.books.forEach(b => Object.assign(b, more[b.slug] || {}));

  // Moods for the reading quiz on the Books page: thoughtful, tender, funny, epic.
  const moods = {
    "jo-beet-jaata-hai": ["thoughtful", "tender"], "godaan": ["thoughtful"], "madhushala": ["thoughtful", "epic"],
    "gunahon-ka-devta": ["tender"], "raag-darbari": ["funny"], "maila-aanchal": ["thoughtful"],
    "kamayani": ["epic", "thoughtful"], "rashmirathi": ["epic"], "tamas": ["thoughtful"],
    "ashadh-ka-ek-din": ["tender"], "yama": ["tender", "thoughtful"],
    "the-god-of-small-things": ["tender", "thoughtful"], "midnights-children": ["epic", "funny"],
    "a-suitable-boy": ["tender", "funny"], "the-guide": ["funny", "thoughtful"], "train-to-pakistan": ["thoughtful"],
    "the-inheritance-of-loss": ["thoughtful"], "pride-and-prejudice": ["funny", "tender"], "jane-eyre": ["tender"],
    "mrs-dalloway": ["thoughtful"], "gitanjali": ["thoughtful", "tender"]
  };
  // Quick reads for the quiz's "quick or long" question; everything else counts as a long read.
  const quick = ["jo-beet-jaata-hai", "madhushala", "rashmirathi", "yama", "ashadh-ka-ek-din", "gitanjali", "train-to-pakistan", "the-guide", "mrs-dalloway"];
  window.PS_DATA.books.forEach(b => { b.mood = moods[b.slug] || []; b.length = quick.includes(b.slug) ? "short" : "long"; });

  // More for the quiz: where it takes you, what it's about, how it leaves you, and how it's written.
  //   setting: village (or small town), city, history (the past or myth), inner (inside someone's mind)
  //   themes:  love, society, family, philosophy (faith and big questions), identity
  //   feel:    hopeful, bittersweet, shaken, smiling
  //   style:   plain (simple and clear), lyrical (rich and poetic), witty
  const tags = {
    "jo-beet-jaata-hai": ["inner", "love philosophy", "bittersweet", "plain"],
    "godaan": ["village", "society family", "shaken", "plain"],
    "madhushala": ["inner", "philosophy", "bittersweet", "lyrical"],
    "gunahon-ka-devta": ["city", "love", "bittersweet", "lyrical"],
    "raag-darbari": ["village", "society", "smiling", "witty"],
    "maila-aanchal": ["village", "society", "bittersweet", "lyrical"],
    "kamayani": ["history", "philosophy", "hopeful", "lyrical"],
    "rashmirathi": ["history", "identity philosophy", "shaken", "lyrical"],
    "tamas": ["history", "society", "shaken", "plain"],
    "ashadh-ka-ek-din": ["history", "love", "bittersweet", "lyrical"],
    "yama": ["inner", "love philosophy", "bittersweet", "lyrical"],
    "the-god-of-small-things": ["village", "family love society", "shaken", "lyrical"],
    "midnights-children": ["history", "identity", "bittersweet", "witty"],
    "a-suitable-boy": ["city", "family love", "hopeful", "plain"],
    "the-guide": ["village", "identity philosophy", "bittersweet", "witty"],
    "train-to-pakistan": ["history", "society", "shaken", "plain"],
    "the-inheritance-of-loss": ["village", "identity", "bittersweet", "lyrical"],
    "pride-and-prejudice": ["city", "love family", "hopeful", "witty"],
    "jane-eyre": ["inner", "love identity", "hopeful", "plain"],
    "mrs-dalloway": ["city", "identity philosophy", "bittersweet", "lyrical"],
    "gitanjali": ["inner", "philosophy", "hopeful", "lyrical"]
  };
  window.PS_DATA.books.forEach(b => { const t = tags[b.slug]; if (t) Object.assign(b, { setting: t[0], themes: t[1].split(" "), feel: t[2], style: t[3] }); });
})();
