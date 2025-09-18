import React, { useState, useCallback, useEffect } from 'react';
import { Activity, ScheduledActivities, ScheduledActivity, UserName } from './types';
import ActivitySidebar from './components/ActivitySidebar';
import Calendar from './components/Calendar';
import UserSelector from './components/UserSelector';
import EditActivityModal from './components/EditActivityModal';
import AddActivityModal from './components/AddActivityModal';
import ActivityDetailModal from './components/ActivityDetailModal';
import { USERS, INITIAL_ACTIVITIES } from './constants';

const SCHEDULED_ACTIVITIES_KEY = 'planned-activities-schedule';
const ACTIVITIES_KEY = 'planned-activities-list';

function App() {
  const [activities, setActivities] = useState<Activity[]>(() => {
    try {
        const storedActivities = localStorage.getItem(ACTIVITIES_KEY);
        return storedActivities ? JSON.parse(storedActivities) : INITIAL_ACTIVITIES;
    } catch (error) {
        console.error("Erreur lors du chargement des activités depuis localStorage", error);
        return INITIAL_ACTIVITIES;
    }
  });

  const [scheduledActivities, setScheduledActivities] = useState<ScheduledActivities>(() => {
    try {
      const saved = localStorage.getItem(SCHEDULED_ACTIVITIES_KEY);
      return saved ? JSON.parse(saved) : {};
    } catch (error) {
      console.error("Erreur lors du chargement du calendrier depuis localStorage", error);
      return {};
    }
  });

  const [currentUser, setCurrentUser] = useState<UserName>(Object.keys(USERS)[0] as UserName);
  const [editingActivity, setEditingActivity] = useState<Activity | null>(null);
  const [isAddingActivity, setIsAddingActivity] = useState(false);
  const [viewingActivity, setViewingActivity] = useState<ScheduledActivity | null>(null);

  useEffect(() => {
    try {
        localStorage.setItem(SCHEDULED_ACTIVITIES_KEY, JSON.stringify(scheduledActivities));
    } catch (error) {
        console.error("Erreur lors de la sauvegarde du calendrier dans localStorage", error);
    }
  }, [scheduledActivities]);

  useEffect(() => {
    try {
        localStorage.setItem(ACTIVITIES_KEY, JSON.stringify(activities));
    } catch (error) {
        console.error("Erreur lors de la sauvegarde des activités dans localStorage", error);
    }
  }, [activities]);

  const handleDropActivity = useCallback((date: string, activity: Activity, user: UserName) => {
    const freshActivity = activities.find(a => a.id === activity.id) || activity;
    const newScheduledActivity: ScheduledActivity = {
      ...freshActivity,
      instanceId: `${date}-${freshActivity.id}-${Date.now()}`,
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

  const handleAddActivity = (newActivityData: Omit<Activity, 'id'>) => {
    const newActivity: Activity = {
      ...newActivityData,
      id: Date.now(), // simple unique ID
    };
    setActivities(prev => [newActivity, ...prev]);
    setIsAddingActivity(false);
  };

  const handleDeleteActivity = (activityId: number) => {
    if (window.confirm("Êtes-vous sûr de vouloir supprimer cette activité ? Cette action est irréversible et la supprimera aussi du calendrier.")) {
      setActivities(prev => prev.filter(act => act.id !== activityId));
      
      // Also remove from schedule
      setScheduledActivities(prevScheduled => {
        const newScheduled = { ...prevScheduled };
        Object.keys(newScheduled).forEach(date => {
            newScheduled[date] = newScheduled[date].filter(act => act.id !== activityId);
            if (newScheduled[date].length === 0) {
              delete newScheduled[date];
            }
        });
        return newScheduled;
      });
    }
  };


  return (
    <div className="flex h-screen bg-gray-100 font-sans">
      <ActivitySidebar 
        activities={activities}
        onEditActivity={setEditingActivity}
        onAddActivity={() => setIsAddingActivity(true)}
        onDeleteActivity={handleDeleteActivity}
      />
      <div className="flex-1 flex flex-col overflow-hidden">
        <header className="p-6 border-b bg-gray-100/80 backdrop-blur-sm">
            <div className="flex justify-between items-center flex-wrap gap-4">
              <h1 className="text-4xl font-bold text-gray-800">Planificateur d'Activités</h1>
              <UserSelector
                users={USERS}
                currentUser={currentUser}
                onSelectUser={setCurrentUser}
              />
            </div>
        </header>
        <main className="flex-1 p-6 overflow-auto">
          <Calendar 
            scheduledActivities={scheduledActivities}
            onDropActivity={(date, activity) => handleDropActivity(date, activity, currentUser)}
            onRemoveActivity={handleRemoveActivity}
            onViewActivity={setViewingActivity}
          />
        </main>
      </div>

      {isAddingActivity && (
        <AddActivityModal
            onClose={() => setIsAddingActivity(false)}
            onSave={handleAddActivity}
        />
      )}
      {editingActivity && (
        <EditActivityModal
          activity={editingActivity}
          onClose={() => setEditingActivity(null)}
          onSave={handleUpdateActivity}
        />
      )}
      {viewingActivity && (
        <ActivityDetailModal
          activity={viewingActivity}
          onClose={() => setViewingActivity(null)}
        />
      )}
    </div>
  );
}

export default App;