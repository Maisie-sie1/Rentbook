import { supabase } from '@/lib/supabase'
import { NextResponse } from 'next/server'

export async function GET(
  request: Request,
  { params }: { params: { id: string } }
) {
  const { id } = params

  try {
    const { data, error } = await supabase
      .from('rentals')
      .select('id')
      .eq('book_id', id)
      .not('status', 'eq', 'returned')
      .maybeSingle()

    if (error) {
      throw error
    }

    return NextResponse.json({ is_rented: !!data })
  } catch (error) {
    console.error('Error checking rental status:', error)
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 })
  }
}
