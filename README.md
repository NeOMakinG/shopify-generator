# Shopify Product Generator

A Next.js application that uses ChatGPT API to generate product images and SEO-optimized descriptions for Moroccan products.

## Features

- **Image Processing**: Upload and manage source images from a dedicated folder
- **AI Generation**: Generate multiple types of content using ChatGPT API:
  - Product images with white background
  - Lifestyle images in European modern living rooms
  - SEO-optimized French descriptions (max 160 words)
  - Moroccan-style product titles
- **Modern UI**: Built with Next.js, TypeScript, and Shadcn UI components
- **Real-time Progress**: Track generation progress with visual indicators

## Setup

1. **Install Dependencies**
   ```bash
   npm install
   ```

2. **Environment Configuration**
   Create a `.env.local` file in the root directory:
   ```env
   OPENAI_API_KEY=your_openai_api_key_here
   NEXT_PUBLIC_APP_URL=http://localhost:3000
   ```

3. **Add Source Images**
   - Place your product images in the `public/source-images/` folder
   - Supported formats: JPG, JPEG, PNG, GIF, WebP

4. **Run the Development Server**
   ```bash
   npm run dev
   ```

5. **Open the Application**
   Navigate to [http://localhost:3000](http://localhost:3000)

## Usage

1. **Select Images**: Choose images from the left panel or upload new ones
2. **Generate Content**: Click "Generate All Content" or generate individual items
3. **Download Results**: View and download generated images and copy text content

## API Endpoints

- `POST /api/generate-product` - Generate product content
  - Body: `{ imageUrl: string, type: 'product' | 'lifestyle' | 'description' | 'title' }`

- `GET /api/images` - List available source images

## Technologies Used

- **Next.js 14** - React framework with App Router
- **TypeScript** - Type safety
- **Tailwind CSS** - Styling
- **Shadcn UI** - Component library
- **React Query** - Data fetching and caching
- **OpenAI API** - AI content generation
- **Lucide React** - Icons

## Project Structure

```
src/
├── app/
│   ├── api/
│   │   ├── generate-product/route.ts
│   │   └── images/route.ts
│   ├── globals.css
│   ├── layout.tsx
│   └── page.tsx
├── components/
│   ├── ui/ (Shadcn components)
│   ├── image-list.tsx
│   └── generation-panel.tsx
├── hooks/
│   └── use-product-generation.ts
├── lib/
│   ├── query-client.ts
│   └── utils.ts
├── providers/
│   └── query-provider.tsx
└── types/
    └── index.ts
```

## Environment Variables

| Variable | Description | Required |
|----------|-------------|----------|
| `OPENAI_API_KEY` | Your OpenAI API key | Yes |
| `NEXT_PUBLIC_APP_URL` | Application URL | No |

## Notes

- Make sure you have sufficient OpenAI API credits
- Generated images are temporary URLs from OpenAI
- The application is optimized for Moroccan products (carpets, lamps, etc.)
- SEO descriptions are generated in French with bold keywords
