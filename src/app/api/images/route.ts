import { NextResponse } from 'next/server'
import { readdir } from 'fs/promises'
import { join } from 'path'

export async function GET() {
  try {
    const sourceImagesPath = join(process.cwd(), 'public', 'source-images')
    
    try {
      const files = await readdir(sourceImagesPath)
      const imageFiles = files.filter(file => 
        /\.(jpg|jpeg|png|gif|webp)$/i.test(file)
      )

      const images = imageFiles.map((file, index) => ({
        id: `file-${index}`,
        name: file,
        url: `/source-images/${file}`,
      }))

      return NextResponse.json(images)
    } catch (error) {
      // Directory doesn't exist or can't be read
      return NextResponse.json([])
    }
  } catch (error) {
    console.error('Error reading images:', error)
    return NextResponse.json([], { status: 500 })
  }
}
