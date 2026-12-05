import type {Meta, StoryObj} from '@storybook/react';
import {useForm} from 'react-hook-form';
import StarRating from './StarRating';

function RatingForm() {
  const form = useForm<any>({defaultValues: {placeMemories: [{rating: 0}]}});
  return <StarRating useForm={form} name="placeMemories.0.rating" idx={0}/>;
}
const meta = {title: '1. Atoms/Input/StarRating', component: RatingForm,
  parameters: {layout: 'centered'}, tags: ['autodocs']} satisfies Meta<typeof RatingForm>;

export default meta;
export const Default: StoryObj<typeof meta> = {};
