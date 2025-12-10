import { PoseOption, BackgroundOption } from './types';

export const POSE_OPTIONS: PoseOption[] = [
  {
    id: 'original',
    label: 'Keep Original',
    description: 'Keep the original pose from the uploaded photo',
    icon: '📸'
  },
  {
    id: 'standing',
    label: 'Model Stand',
    description: 'Standing tall, hands by sides or on hips, facing forward',
    icon: '🧍‍♀️'
  },
  {
    id: 'walking',
    label: 'Street Walk',
    description: 'Casual walking motion, dynamic lighting',
    icon: '🚶'
  },
  {
    id: 'sitting',
    label: 'Casual Sit',
    description: 'Sitting comfortably on a stool or chair',
    icon: '🪑'
  }
];

export const BACKGROUND_OPTIONS: BackgroundOption[] = [
  {
    id: 'original',
    label: 'Keep Original',
    description: 'Keep the original background',
    previewColor: 'bg-gray-800'
  },
  {
    id: 'studio',
    label: 'Studio Grey',
    description: 'Professional photography studio with seamless grey backdrop and softbox lighting',
    previewColor: 'bg-gradient-to-br from-gray-200 to-gray-400'
  },
  {
    id: 'urban',
    label: 'Urban Street',
    description: 'Blurred city street background, daytime, depth of field',
    previewColor: 'bg-gradient-to-br from-blue-800 to-gray-900'
  },
  {
    id: 'nature',
    label: 'Nature Park',
    description: 'Soft focus greenery and park sunlight',
    previewColor: 'bg-gradient-to-br from-green-800 to-yellow-900'
  }
];