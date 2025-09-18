
import React, { useState, useCallback } from 'react';
import { Activity, ScheduledActivities, ScheduledActivity, UserName } from './types';
import ActivitySidebar from './components/ActivitySidebar';
import Calendar from './components/Calendar';
import UserSelector from './components/UserSelector';
import EditActivityModal from './components/EditActivityModal';
import { USERS, INITIAL_ACTIVITIES } from './constants';

function App() {
  const [activities, setActivities] = useState<Activity[]>(INITIAL_ACTIVITIES);
  const [scheduledActivities, setScheduledActivities] = useState<ScheduledActivities>({});
  const [currentUser, setCurrentUser] = useState<UserName>(Object.keys(USERS)[0] as UserName);
  const [editingActivity, setEditingActivity] = useState<Activity | null>(null);

  const handleDropActivity = useCallback((date: string, activity: Activity, user: UserName) => {
    const freshActivity = activities.find(a => a.id === activity.id) || activity;
    const newScheduledActivity: ScheduledActivity = {
      ...freshActivity,
      instanceId: `${date}-${freshActivity.id}-${Date.now()}`, // Unique ID for this instance
      scheduledBy: user,
    };

    setScheduledActivities(prev => {
      const activitiesForDate = prev[date] ? [...prev[date]] : [];
      activitiesForDate.push(newScheduledActivity);
      return { ...prev, [date]: activitiesForDate };
    });
  }, [activities]);
  
  const handleRemoveActivity = useCallback((date: string, instanceId: string) => {
    setScheduledActivities(prev => {
      const activitiesForDate = prev[date] || [];
      const updatedActivities = activitiesForDate.filter(act => act.instanceId !== instanceId);
      
      const newSchedule = { ...prev };
      if (updatedActivities.length > 0) {
        newSchedule[date] = updatedActivities;
      } else {
        delete newSchedule[date];
      }
      return newSchedule;
    });
  }, []);

  const handleUpdateActivity = (updatedActivity: Activity) => {
    setActivities(prevActivities =>
      prevActivities.map(act => (act.id === updatedActivity.id ? updatedActivity : act))
    );
    
    // Also update any scheduled instances of this activity
    setScheduledActivities(prevScheduled => {
        const newScheduled = { ...prevScheduled };
        Object.keys(newScheduled).forEach(date => {
            newScheduled[date] = newScheduled[date].map(act => 
                act.id === updatedActivity.id ? { ...act, ...updatedActivity } : act
            );
        });
        return newScheduled;
    });

    setEditingActivity(null);
  };


  return (
    <div className="flex h-screen bg-gray-100 font-sans">
      <ActivitySidebar 
        activities={activities}
        onEditActivity={setEditingActivity}
      />
      <main className="flex-1 p-6 overflow-auto">
        <header className="mb-6">
            <div className="flex justify-between items-center flex-wrap gap-4">
              <h1 className="text-4xl font-bold text-gray-800">Planificateur d'Activités</h1>
              <UserSelector
                users={USERS}
                currentUser={currentUser}
                onSelectUser={setCurrentUser}
              />
            </div>
            <p className="text-gray-600 mt-2">
                Sélectionnez un utilisateur, puis faites glisser une activité sur une date du calendrier.
            </p>
        </header>
        <Calendar 
          scheduledActivities={scheduledActivities}
          onDropActivity={(date, activity) => handleDropActivity(date, activity, currentUser)}
          onRemoveActivity={handleRemoveActivity}
        />
      </main>
      {editingActivity && (
        <EditActivityModal
          activity={editingActivity}
          onClose={() => setEditingActivity(null)}
          onSave={handleUpdateActivity}
        />
      )}
    </div>
  );
}

export default App;